import express from "express";
const optionsRouter = express.Router();
export default optionsRouter;

import requireUser from "#middleware/requireUser";
import requireBody from "#middleware/requireBody";
import {
  getQuestionOptionWithOwner,
  questionOptionHasAnswers,
  updateQuestionOption,
  deleteQuestionOption,
} from "#db/queries/question_option";

optionsRouter.use(requireUser);

// Loads the option (404 if missing) and ensures the user owns its form (403)
async function loadOwnedOption(req, res, next) {
  const option = await getQuestionOptionWithOwner(req.params.id);
  if (!option) return res.status(404).send("Option not found.");
  if (option.owner_user_id !== req.user.id) {
    return res.status(403).send("You do not own this option.");
  }
  req.option = option;
  next();
}

// Label must be a non-empty string; it is trimmed before saving
function requireLabel(req, res, next) {
  if (typeof req.body.label !== "string") {
    return res.status(400).send("Label must be a string.");
  }
  req.body.label = req.body.label.trim();
  next();
}

optionsRouter
  .route("/:id")
  .patch(requireBody(["label"]), requireLabel, loadOwnedOption, async (req, res) => {
    const option = await updateQuestionOption(
      req.option.id,
      req.body.label,
      req.user.id,
    );
    res.send(option);
  })
  .delete(loadOwnedOption, async (req, res) => {
    if (await questionOptionHasAnswers(req.option.id)) {
      return res
        .status(409)
        .send("Option already has answers and cannot be deleted.");
    }
    await deleteQuestionOption(req.option.id);
    res.sendStatus(204);
  });
