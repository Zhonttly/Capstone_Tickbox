import express from "express";
const optionsRouter = express.Router();
export default optionsRouter;

import requireUser from "#middleware/requireUser";
import requireBody from "#middleware/requireBody";
import {
  updateQuestionOption,
  deleteQuestionOption,
} from "#db/queries/question_option";

optionsRouter.use(requireUser);

optionsRouter
  .route("/:id")
  .patch(requireBody(["label"]), async (req, res) => {
    const option = await updateQuestionOption(
      req.params.id,
      req.body.label,
      req.user.id,
    );
    if (!option) return res.status(404).send("Option not found.");
    res.send(option);
  })
  .delete(async (req, res) => {
    const option = await deleteQuestionOption(req.params.id);
    if (!option) return res.status(404).send("Option not found.");
    res.sendStatus(204);
  });
