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

  // const hashedPassword = await bcrypt.hash(password, 11);

  const {
    rows: [user],
  } = await db.query(sql, [displayName, email, password]);
  return user;
}
