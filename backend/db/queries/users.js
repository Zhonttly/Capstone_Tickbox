import db from "#db/client";
import bcrypt from "bcrypt";

// Create a new user
export async function createUser(email, password, displayName = email) {
  const sql = `
  INSERT INTO users
    (display_name, email, password, active, created_at, updated_at)
  VALUES
    ($1, $2, $3, true, NOW(), NOW())
  RETURNING *
  `;

  const hashedPassword = await bcrypt.hash(password, 11);

  const {
    rows: [user],
  } = await db.query(sql, [displayName, email, hashedPassword]);
  return user;
}

// Returns the user if the email exists and the password matches
export async function getUserByEmailAndPassword(email, password) {
  const sql = `
  SELECT *
  FROM users
  WHERE email = $1
  `;
  const {
    rows: [user],
  } = await db.query(sql, [email]);
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return null;

  return user;
}

// Retrieves the user by a matching user id
export async function getUserById(id) {
  const sql = `
  SELECT *
  FROM users
  WHERE id = $1
  `;
  const {
    rows: [user],
  } = await db.query(sql, [id]);
  return user;
}
