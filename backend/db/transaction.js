import db from "#db/client";

// Runs fn inside BEGIN/COMMIT, rolling back on error.
// Caveat: db is a single pg.Client, so concurrent transactions can interleave.
export default async function withTransaction(fn) {
  await db.query("BEGIN");
  try {
    const result = await fn();
    await db.query("COMMIT");
    return result;
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  }
}
