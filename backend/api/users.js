import express from "express";
const usersRouter = express.Router();
export default usersRouter;

import requireBody from "#middleware/requireBody";
import { createToken } from "#utils/jwt";
import { createUser, getUserByEmailAndPassword } from "#db/queries/users";

usersRouter
  .route("/register")
  .post(requireBody(["email", "password"]), async (req, res) => {
    const { email, password } = req.body;

    const user = await createUser(email, password);
    const token = createToken({ id: user.id, email: user.email });

    res.status(201).send(token);
  });

usersRouter
  .route("/login")
  .post(requireBody(["email", "password"]), async (req, res) => {
    const { email, password } = req.body;

    const user = await getUserByEmailAndPassword(email, password);
    if (!user) {
      return res.status(401).send("Invalid email or password.");
    }

    const token = createToken({ id: user.id, email: user.email });
    res.send(token);
  });
