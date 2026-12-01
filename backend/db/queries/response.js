import db from "#db/client";

// Create a new response
export async function createResponse(formId) {
  const sql = `
  INSERT INTO response
    (form_id, submitted_at)
  VALUES
    ($1, NOW())
  RETURNING *
  `;

  const {
    rows: [response],
  } = await db.query(sql, [formId]);
  return response;
}
