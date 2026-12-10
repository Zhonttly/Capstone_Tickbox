import db from "#db/client";
import withTransaction from "#db/transaction";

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
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next 
     FROM question 
     WHERE form_id = $1`,
    [formId],
  );
  return row.next;
}

// Sets sort_order = position (1-based) in orderedIds for the form's questions
export async function reorderQuestions(formId, orderedIds, userId) {
  const sql = `
  UPDATE question q
  SET sort_order = o.pos, 
      updated_at = NOW(), 
      updated_by = $3
  FROM unnest($2::int[]) WITH ORDINALITY AS o(id, pos)
  WHERE q.id = o.id AND q.form_id = $1
  `;
  await db.query(sql, [formId, orderedIds, userId]);
}

const QUESTION_WITH_OPTIONS = `
  SELECT q.*, 
         l.title AS question_type,
    COALESCE(
      (SELECT json_agg(json_build_object('id', qo.id, 'label', qo.label, 'sort_order', qo.sort_order)
                       ORDER BY qo.sort_order, qo.id)
       FROM question_option qo WHERE qo.question_id = q.id),
      '[]'::json) AS options
  FROM question q
  JOIN lookup l ON l.id = q.question_type_id
`;

// A question (with nested options) along with the id of the user who owns its form
export async function getQuestionWithOwner(id) {
  const sql = `
  SELECT x.*, 
         f.owner_user_id
  FROM (${QUESTION_WITH_OPTIONS} WHERE q.id = $1) x
  JOIN form f ON f.id = x.form_id
  `;
  const {
    rows: [question],
  } = await db.query(sql, [id]);
  return question;
}

// Updates a question's editable fields and returns it with its options
export async function updateQuestion(
  id,
  {
    question_type_id,
    label,
    is_required,
    scale_min,
    scale_max,
    low_label,
    high_label,
  },
  userId,
) {
  const sql = `
  UPDATE question
  SET question_type_id = $2, 
      label = $3, 
      is_required = $4,
      scale_min = $5, 
      scale_max = $6, 
      low_label = $7, 
      high_label = $8,
      updated_at = NOW(), 
      updated_by = $9
  WHERE id = $1
  `;
  await db.query(sql, [
    id,
    question_type_id,
    label,
    is_required,
    scale_min,
    scale_max,
    low_label,
    high_label,
    userId,
  ]);
  const {
    rows: [question],
  } = await db.query(`${QUESTION_WITH_OPTIONS} WHERE q.id = $1`, [id]);
  return question;
}

// Deletes a question along with its options and any answers to it
export async function deleteQuestionCascade(id) {
  await withTransaction(async () => {
    await db.query(
      `DELETE FROM answer_option WHERE answer_id IN
         (SELECT id FROM answer WHERE question_id = $1)
       OR option_id IN (SELECT id FROM question_option WHERE question_id = $1)`,
      [id],
    );
    await db.query(`DELETE FROM answer WHERE question_id = $1`, [id]);
    await db.query(`DELETE FROM question_option WHERE question_id = $1`, [id]);
    await db.query(`DELETE FROM question WHERE id = $1`, [id]);
  });
}
