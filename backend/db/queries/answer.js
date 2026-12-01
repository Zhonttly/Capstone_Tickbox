import db from "#db/client";

// Create a new answer. Provide whichever of text / number / date applies.
export async function createAnswer(
  responseId,
  questionId,
  { text = null, number = null, date = null } = {},
) {
  const sql = `
  INSERT INTO answer
    (response_id, question_id, text_value, number_value, date_value)
  VALUES
    ($1, $2, $3, $4, $5)
  RETURNING *
  `;

  const {
    rows: [answer],
  } = await db.query(sql, [responseId, questionId, text, number, date]);
  return answer;
}
