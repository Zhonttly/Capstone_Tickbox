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

// Get an option along with the id of the user who owns its form
export async function getQuestionOptionWithOwner(id) {
  const sql = `
  SELECT qo.*, f.owner_user_id
  FROM question_option qo
  JOIN question q ON q.id = qo.question_id
  JOIN form f ON f.id = q.form_id
  WHERE qo.id = $1
  `;
  const {
    rows: [question_option],
  } = await db.query(sql, [id]);
  return question_option;
}

// True if any answer has selected this option
export async function questionOptionHasAnswers(id) {
  const sql = `
  SELECT EXISTS (SELECT 1 FROM answer_option WHERE option_id = $1) AS has_answers
  `;
  const {
    rows: [{ has_answers }],
  } = await db.query(sql, [id]);
  return has_answers;
}

// Update the label of an option
export async function updateQuestionOption(id, label, userId) {
  const sql = `
  UPDATE question_option
  SET label = $2, 
      updated_by = $3, 
      updated_at = NOW()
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

// All options of a question in order
export async function getQuestionOptionsByQuestion(questionId) {
  const { rows } = await db.query(
    `SELECT * 
     FROM question_option 
     WHERE question_id = $1 
     ORDER BY sort_order, id`,
    [questionId],
  );
  return rows;
}

export async function getNextQuestionOptionSortOrder(questionId) {
  const {
    rows: [row],
  } = await db.query(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next 
     FROM question_option 
     WHERE question_id = $1`,
    [questionId],
  );
  return row.next;
}
