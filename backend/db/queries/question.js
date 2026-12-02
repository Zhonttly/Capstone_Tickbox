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

// All questions of a form in order, each with its options nested
export async function getQuestionsByForm(formId) {
  const sql = `
  SELECT q.*, l.title AS question_type,
    COALESCE(
      (SELECT json_agg(json_build_object('id', qo.id, 'label', qo.label, 'sort_order', qo.sort_order)
                       ORDER BY qo.sort_order, qo.id)
       FROM question_option qo WHERE qo.question_id = q.id),
      '[]'::json) AS options
  FROM question q
  JOIN lookup l ON l.id = q.question_type_id
  WHERE q.form_id = $1
  ORDER BY q.sort_order, q.id
  `;
  const { rows } = await db.query(sql, [formId]);
  return rows;
}

export async function getNextQuestionSortOrder(formId) {
  const {
    rows: [row],
  } = await db.query(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM question WHERE form_id = $1`,
    [formId],
  );
  return row.next;
}

// Sets sort_order = position (1-based) in orderedIds for the form's questions
export async function reorderQuestions(formId, orderedIds, userId) {
  const sql = `
  UPDATE question q
  SET sort_order = o.pos, updated_at = NOW(), updated_by = $3
  FROM unnest($2::int[]) WITH ORDINALITY AS o(id, pos)
  WHERE q.id = o.id AND q.form_id = $1
  `;
  await db.query(sql, [formId, orderedIds, userId]);
}
