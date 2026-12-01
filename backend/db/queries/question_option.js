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

// Update the label of an option
export async function updateQuestionOption(id, label, userId) {
  const sql = `
  UPDATE question_option
  SET label = $2, updated_by = $3, updated_at = NOW()
  WHERE id = $1
  RETURNING *
  `;
  const {
    rows: [question_option],
  } = await db.query(sql, [id, label, userId]);
  return question_option;
}

// Delete an option
export async function deleteQuestionOption(id) {
  const sql = `
  DELETE FROM question_option
  WHERE id = $1
  RETURNING *
  `;
  const {
    rows: [question_option],
  } = await db.query(sql, [id]);
  return question_option;
}
