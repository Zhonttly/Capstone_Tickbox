import db from "#db/client";

// Create a new question
export async function createQuestion(
  formId,
  question_type_id,
  label,
  is_required,
  sort_order,
  scale_min,
  scale_max,
  low_label,
  high_label,
  userId,
) {
  const sql = `
  INSERT INTO question
    (form_id, 
    question_type_id, 
    label, 
    is_required, 
    sort_order, 
    scale_min, 
    scale_max, 
    low_label, 
    high_label, 
    active, 
    created_at,
    created_by,
    updated_at,
    updated_by)
  VALUES
    ($1,
    $2,
    $3,
    $4,
    $5,
    $6,
    $7,
    $8,
    $9,
    true,
    NOW(),
    $10,
    NOW(),
    $10)
  RETURNING *
  `;

  const {
    rows: [question],
  } = await db.query(sql, [
    formId,
    question_type_id,
    label,
    is_required,
    sort_order,
    scale_min,
    scale_max,
    low_label,
    high_label,
    userId,
  ]);
  return question;
}
