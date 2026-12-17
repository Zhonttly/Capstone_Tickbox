import pg from "pg";

// Return DATE columns as plain "YYYY-MM-DD" strings. By default node-pg turns
// them into a JS Date at server-local midnight, which JSON-serializes as a UTC
// timestamp and shifts the day back for viewers west of UTC.
pg.types.setTypeParser(1082, (v) => v);

const db = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
export default db;
