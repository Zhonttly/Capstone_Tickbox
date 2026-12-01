import db from "#db/client";

// Link an answer to a chosen question option
export async function createAnswerOption(answerId, optionId) {
  const sql = `
  INSERT INTO answer_option
    (answer_id, option_id)
  VALUES
    ($1, $2)
  RETURNING *
  `;

  const {
    rows: [answerOption],
  } = await db.query(sql, [answerId, optionId]);
  return answerOption;
}
