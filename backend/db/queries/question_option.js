import db from "#db/client";

// Create a new question-option junction record
export async function createQuestionOption(
  question_id,
  label,
  sort_order,
  userId,
) {
  const sql = `
  INSERT INTO question_option
    (question_id,
    label, 
    sort_order, 
    active, 
    created_at,
    created_by,
    updated_at,
    updated_by)
  VALUES
    ($1,
    $2,
    $3,
    true,
    NOW(),
    $4,
    NOW(),
    $4)
  RETURNING *
  `;

  const {
    rows: [question_option],
  } = await db.query(sql, [question_id, label, sort_order, userId]);
  return question_option;
}
