import express from "express";
const formsRouter = express.Router();
export default formsRouter;

import requireUser from "#middleware/requireUser";
import requireBody from "#middleware/requireBody";
import withTransaction from "#db/transaction";
import {
  createForm,
  getFormsByOwner,
  getFormWithOwner,
  updateForm,
  setFormStatus,
  deleteFormCascade,
  duplicateForm,
} from "#db/queries/form";
import { getLookup, getLookupById } from "#db/queries/lookup";
import {
  createQuestion,
  getQuestionsByForm,
  getNextQuestionSortOrder,
  reorderQuestions,
} from "#db/queries/question";
import { createQuestionOption } from "#db/queries/question_option";
import {
  getResponsesByForm,
  getResponseByIdAndForm,
  getFormResults,
} from "#db/queries/response";

const CHOICE_TYPES = ["Multiple Choice", "Dropdown", "Checkbox"];

formsRouter.use(requireUser);

// Loads the form (404 if missing) and ensures the user owns it (403)
async function loadOwnedForm(req, res, next) {
  const form = await getFormWithOwner(req.params.id);
  if (!form) return res.status(404).send("Form not found.");
  if (form.owner_user_id !== req.user.id) {
    return res.status(403).send("You do not own this form.");
  }
  req.form = form;
  next();
}

// Optional text fields must be strings (or null/absent); text is trimmed
function validateFormFields(req, res, next) {
  const { title, description, site_bg_color, form_bg_color } = req.body;
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).send("Title must be a non-empty string.");
  }
  for (const [name, value] of Object.entries({
    description,
    site_bg_color,
    form_bg_color,
  })) {
    if (value !== undefined && value !== null && typeof value !== "string") {
      return res.status(400).send(`${name} must be a string.`);
    }
  }
  req.body.title = title.trim();
  next();
}

formsRouter
  .route("/")
  .get(async (req, res) => {
    res.send(await getFormsByOwner(req.user.id));
  })
  .post(requireBody(["title"]), validateFormFields, async (req, res) => {
    const { title, description, site_bg_color, form_bg_color } = req.body;
    const draft = await getLookup("form_status", "Draft");
    const created = await createForm(
      req.user.id,
      title,
      description ?? null,
      draft.id,
      site_bg_color ?? null,
      form_bg_color ?? null,
      req.user.id,
    );
    res.status(201).send(await getFormWithOwner(created.id));
  });

formsRouter
  .route("/:id")
  .get(loadOwnedForm, (req, res) => {
    res.send(req.form);
  })
  .put(
    requireBody(["title"]),
    validateFormFields,
    loadOwnedForm,
    async (req, res) => {
      const { title, description, site_bg_color, form_bg_color, status } =
        req.body;
      let status_id = req.form.status_id;
      if (status !== undefined) {
        const lookup =
          typeof status === "string"
            ? await getLookup("form_status", status)
            : null;
        if (!lookup) {
          return res.status(400).send('Status must be "Draft" or "Published".');
        }
        status_id = lookup.id;
      }
      const form = await updateForm(
        req.form.id,
        {
          title,
          description: description ?? null,
          site_bg_color: site_bg_color ?? null,
          form_bg_color: form_bg_color ?? null,
          status_id,
        },
        req.user.id,
      );
      res.send(form);
    },
  )
  .delete(loadOwnedForm, async (req, res) => {
    await deleteFormCascade(req.form.id);
    res.sendStatus(204);
  });

// Toggles Draft <-> Published
formsRouter.patch("/:id/publish", loadOwnedForm, async (req, res) => {
  const target = req.form.status === "Published" ? "Draft" : "Published";
  const lookup = await getLookup("form_status", target);
  res.send(await setFormStatus(req.form.id, lookup.id, req.user.id));
});

formsRouter.post("/:id/duplicate", loadOwnedForm, async (req, res) => {
  res.status(201).send(await duplicateForm(req.form.id, req.user.id));
});

formsRouter.put(
  "/:id/questions/order",
  requireBody(["order"]),
  loadOwnedForm,
  async (req, res) => {
    const { order } = req.body;
    if (!Array.isArray(order) || !order.every(Number.isInteger)) {
      return res.status(400).send("Order must be an array of question ids.");
    }
    const existing = await getQuestionsByForm(req.form.id);
    const ids = existing.map((q) => q.id).sort((a, b) => a - b);
    const given = [...order].sort((a, b) => a - b);
    if (
      ids.length !== given.length ||
      !ids.every((id, i) => id === given[i])
    ) {
      return res
        .status(400)
        .send("Order must contain each question of the form exactly once.");
    }
    await reorderQuestions(req.form.id, order, req.user.id);
    res.send(await getQuestionsByForm(req.form.id));
  },
);

// Validates question fields and resolves question_type into req.questionType
async function validateQuestion(req, res, next) {
  const { label, question_type, is_required, options, scale_min, scale_max } =
    req.body;
  if (typeof label !== "string" || !label.trim()) {
    return res.status(400).send("Label must be a non-empty string.");
  }
  if (is_required !== undefined && typeof is_required !== "boolean") {
    return res.status(400).send("is_required must be a boolean.");
  }
  for (const [name, value] of Object.entries({ scale_min, scale_max })) {
    if (value != null && !Number.isInteger(value)) {
      return res.status(400).send(`${name} must be an integer.`);
    }
  }
  for (const name of ["low_label", "high_label"]) {
    const value = req.body[name];
    if (value != null && typeof value !== "string") {
      return res.status(400).send(`${name} must be a string.`);
    }
  }
  let type;
  if (typeof question_type === "string") {
    type = await getLookup("question_type", question_type);
  } else if (Number.isInteger(question_type)) {
    type = await getLookupById("question_type", question_type);
  }
  if (!type) return res.status(400).send("Unknown question type.");

  if (options !== undefined) {
    if (
      !Array.isArray(options) ||
      !options.every((o) => typeof o === "string" && o.trim())
    ) {
      return res.status(400).send("Options must be an array of non-empty strings.");
    }
    if (!CHOICE_TYPES.includes(type.title)) {
      return res
        .status(400)
        .send(`Options are not allowed for ${type.title} questions.`);
    }
  }
  req.body.label = label.trim();
  req.questionType = type;
  next();
}

formsRouter
  .route("/:id/questions")
  .get(loadOwnedForm, async (req, res) => {
    res.send(await getQuestionsByForm(req.form.id));
  })
  .post(
    requireBody(["label", "question_type"]),
    loadOwnedForm,
    validateQuestion,
    async (req, res) => {
      const {
        label,
        is_required,
        options = [],
        scale_min,
        scale_max,
        low_label,
        high_label,
      } = req.body;
      const questionId = await withTransaction(async () => {
        const question = await createQuestion(
          req.form.id,
          req.questionType.id,
          label,
          is_required ?? false,
          await getNextQuestionSortOrder(req.form.id),
          scale_min ?? null,
          scale_max ?? null,
          low_label ?? null,
          high_label ?? null,
          req.user.id,
        );
        for (const [i, optionLabel] of options.entries()) {
          await createQuestionOption(
            question.id,
            optionLabel.trim(),
            i + 1,
            req.user.id,
          );
        }
        return question.id;
      });
      const questions = await getQuestionsByForm(req.form.id);
      res.status(201).send(questions.find((q) => q.id === questionId));
    },
  );

formsRouter.get("/:id/results", loadOwnedForm, async (req, res) => {
  res.send(await getFormResults(req.form.id));
});

formsRouter.get("/:id/responses", loadOwnedForm, async (req, res) => {
  res.send(await getResponsesByForm(req.form.id));
});

formsRouter.get(
  "/:id/responses/:responseId",
  loadOwnedForm,
  async (req, res) => {
    const response = await getResponseByIdAndForm(
      req.params.responseId,
      req.form.id,
    );
    if (!response) return res.status(404).send("Response not found.");
    res.send(response);
  },
);
