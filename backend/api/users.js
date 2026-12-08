import express from "express";
const usersRouter = express.Router();
export default usersRouter;

import requireBody from "#middleware/requireBody";
import { createToken } from "#utils/jwt";
import { createUser, getUserByEmailAndPassword } from "#db/queries/users";

// Emails are case-insensitive and ignore surrounding spaces
function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

usersRouter
  .route("/register")
  .post(requireBody(["email", "password", "displayName"]), async (req, res) => {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);
    if (!email) return res.status(400).send("Invalid email.");
    const displayName = String(req.body.displayName).trim();

    const user = await createUser(email, password, displayName);
    const token = createToken({ id: user.id, email: user.email });

    res.status(201).send(token);
  });

usersRouter
  .route("/login")
  .post(requireBody(["email", "password"]), async (req, res) => {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);
    if (!email) return res.status(400).send("Invalid email.");

    const user = await getUserByEmailAndPassword(email, password);
    if (!user) {
      return res.status(401).send("Invalid email or password.");
    }

    const token = createToken({ id: user.id, email: user.email });
    res.send(token);
  });
