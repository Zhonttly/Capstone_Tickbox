import express from "express";
const publicRouter = express.Router();
export default publicRouter;

import { getPublishedForm } from "#db/queries/form";
import { getQuestionsByForm } from "#db/queries/question";
import { createResponseWithAnswers } from "#db/queries/response";

const SINGLE_CHOICE = ["Multiple Choice", "Dropdown"];
const MULTI_CHOICE = ["Checkbox"];

// Loads a Published form (404 if missing or not published) into req.form
async function loadPublishedForm(req, res, next) {
  const form = await getPublishedForm(req.params.id);
  if (!form) return res.status(404).send("Form not found.");
  req.form = form;
  next();
}

const isDateString = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;

// Converts one answer's value for a question into answer columns.
// Returns { answer } on success, { empty: true } if blank, or { error }.
function parseValue(question, value) {
  const type = question.question_type;
  const optionIds = question.options.map((o) => o.id);

  if (type === "Text Input") {
    if (typeof value !== "string") return { error: "must be a string" };
    const text = value.trim();
    return text ? { answer: { text } } : { empty: true };
  }
  if (type === "Scale") {
    if (value === null || value === "") return { empty: true };
    if (!Number.isInteger(value)) return { error: "must be an integer" };
    if (
      (question.scale_min != null && value < question.scale_min) ||
      (question.scale_max != null && value > question.scale_max)
    ) {
      return { error: "is outside the scale range" };
    }
    return { answer: { number: value } };
  }
  if (type === "Calendar") {
    if (value === null || value === "") return { empty: true };
    if (!isDateString(value)) return { error: "must be a YYYY-MM-DD date" };
    return { answer: { date: value } };
  }
  if (SINGLE_CHOICE.includes(type)) {
    if (value === null || value === "") return { empty: true };
    if (!Number.isInteger(value) || !optionIds.includes(value)) {
      return { error: "must be one of the question's option ids" };
    }
    return { answer: { option_ids: [value] } };
  }
  if (MULTI_CHOICE.includes(type)) {
    if (!Array.isArray(value)) return { error: "must be an array of option ids" };
    if (value.length === 0) return { empty: true };
    if (
      !value.every((id) => Number.isInteger(id) && optionIds.includes(id)) ||
      new Set(value).size !== value.length
    ) {
      return { error: "must be distinct option ids of the question" };
    }
    return { answer: { option_ids: value } };
  }
  return { error: "has an unsupported question type" };
}

publicRouter.get("/forms/:id", loadPublishedForm, async (req, res) => {
  const questions = await getQuestionsByForm(req.form.id);
  res.send({
    ...req.form,
    questions: questions.map(
      ({ created_at, created_by, updated_at, updated_by, active, ...q }) => q,
    ),
  });
});

publicRouter.post(
  "/forms/:id/responses",
  loadPublishedForm,
  async (req, res) => {
    const body = req.body;
    if (!body || !Array.isArray(body.answers)) {
      return res.status(400).send("answers must be an array.");
    }
    const questions = await getQuestionsByForm(req.form.id);
    const byId = new Map(questions.map((q) => [q.id, q]));

    const parsed = new Map(); // question id -> answer columns
    for (const item of body.answers) {
      if (!item || typeof item !== "object" || !Number.isInteger(item.question_id)) {
        return res.status(400).send("Each answer needs an integer question_id.");
      }
      const question = byId.get(item.question_id);
      if (!question) {
        return res
          .status(400)
          .send(`Question ${item.question_id} does not belong to this form.`);
      }
      if (parsed.has(question.id)) {
        return res.status(400).send(`Question ${question.id} is answered twice.`);
      }
      const result = parseValue(question, item.value);
      if (result.error) {
        return res.status(400).send(`Answer for question ${question.id} ${result.error}.`);
      }
      parsed.set(question.id, result.empty ? null : result.answer);
    }

    const missing = questions
      .filter((q) => q.is_required && !parsed.get(q.id))
      .map((q) => q.id);
    if (missing.length > 0) {
      return res.status(400).send(`Missing answers: ${missing.join(", ")}`);
    }

    const answers = [...parsed.entries()]
      .filter(([, answer]) => answer)
      .map(([question_id, answer]) => ({ question_id, ...answer }));
    const response = await createResponseWithAnswers(req.form.id, answers);
    res.status(201).send(response);
  },
);
