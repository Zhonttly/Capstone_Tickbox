import express from "express";
const app = express();
export default app;

import morgan from "morgan";

import getUserFromToken from "#middleware/getUserFromToken";

import usersRouter from "#api/users";
import optionsRouter from "#api/options";
import formsRouter from "#api/forms";
import questionsRouter from "#api/questions";
import publicRouter from "#api/public";

import cors from "cors";

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(getUserFromToken);

app.use("/users", usersRouter);
app.use("/options", optionsRouter);
app.use("/forms", formsRouter);
app.use("/questions", questionsRouter);
app.use("/public", publicRouter);

app.use((err, req, res, next) => {
  // A switch statement can be used instead of if statements
  // when multiple cases are handled the same way.
  switch (err.code) {
    // Invalid type
    case "22P02":
      return res.status(400).send(err.message);
    // Unique constraint violation
    case "23505":
    // Foreign key violation
    case "23503":
      return res.status(400).send(err.detail);
    default:
      next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Sorry! Something went wrong.");
});
