import express from "express";
const questionsRouter = express.Router();
export default questionsRouter;

import requireUser from "#middleware/requireUser";
import requireBody from "#middleware/requireBody";
import { getLookup, getLookupById } from "#db/queries/lookup";
import {
  getQuestionWithOwner,
  updateQuestion,
  deleteQuestionCascade,
} from "#db/queries/question";
import {
  createQuestionOption,
  getQuestionOptionsByQuestion,
  getNextQuestionOptionSortOrder,
} from "#db/queries/question_option";

questionsRouter.use(requireUser);

// Loads the question (404 if missing) and ensures the user owns its form (403)
async function loadOwnedQuestion(req, res, next) {
  const question = await getQuestionWithOwner(req.params.id);
  if (!question) return res.status(404).send("Question not found.");
  if (question.owner_user_id !== req.user.id) {
    return res.status(403).send("You do not own this question.");
  }
  req.question = question;
  next();
}

// Validates question fields and resolves question_type into req.questionType
async function validateQuestion(req, res, next) {
  const { label, question_type, is_required } = req.body;
  if (typeof label !== "string" || !label.trim()) {
    return res.status(400).send("Label must be a non-empty string.");
  }
  if (is_required !== undefined && typeof is_required !== "boolean") {
    return res.status(400).send("is_required must be a boolean.");
  }
  for (const name of ["scale_min", "scale_max"]) {
    const value = req.body[name];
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

  req.body.label = label.trim();
  req.questionType = type;
  next();
}

questionsRouter
  .route("/:id")
  .patch(
    requireBody(["label", "question_type"]),
    validateQuestion,
    loadOwnedQuestion,
    async (req, res) => {
      const current = req.question;
      const { label, is_required, scale_min, scale_max, low_label, high_label } =
        req.body;
      // Optional fields that are omitted keep their current value;
      // an explicit null clears them
      const pick = (value, existing) => (value === undefined ? existing : value);
      res.send(
        await updateQuestion(
          current.id,
          {
            question_type_id: req.questionType.id,
            label,
            is_required: pick(is_required, current.is_required),
            scale_min: pick(scale_min, current.scale_min),
            scale_max: pick(scale_max, current.scale_max),
            low_label: pick(low_label, current.low_label),
            high_label: pick(high_label, current.high_label),
          },
          req.user.id,
        ),
      );
    },
  )
  .delete(loadOwnedQuestion, async (req, res) => {
    await deleteQuestionCascade(req.question.id);
    res.sendStatus(204);
  });

questionsRouter
  .route("/:id/options")
  .get(loadOwnedQuestion, async (req, res) => {
    res.send(await getQuestionOptionsByQuestion(req.question.id));
  })
  .post(requireBody(["label"]), async (req, res, next) => {
    if (typeof req.body.label !== "string") {
      return res.status(400).send("Label must be a string.");
    }
    req.body.label = req.body.label.trim();
    next();
  }, loadOwnedQuestion, async (req, res) => {
    const option = await createQuestionOption(
      req.question.id,
      req.body.label,
      await getNextQuestionOptionSortOrder(req.question.id),
      req.user.id,
    );
    res.status(201).send(option);
  });
