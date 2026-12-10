import db from "#db/client";
import withTransaction from "#db/transaction";
import { createAnswer } from "#db/queries/answer";
import { createAnswerOption } from "#db/queries/answer_option";

const RESPONSE_SELECT = `
  SELECT r.id, r.form_id, r.submitted_at,
    COALESCE(
      (SELECT json_agg(json_build_object(
          'question_id', a.question_id,
          'text_value', a.text_value,
          'number_value', a.number_value,
          'date_value', a.date_value,
          'options', COALESCE(
            (SELECT json_agg(json_build_object('id', qo.id, 'label', qo.label) ORDER BY qo.sort_order)
             FROM answer_option ao JOIN question_option qo ON qo.id = ao.option_id
             WHERE ao.answer_id = a.id), '[]'::json)
        ) ORDER BY a.question_id)
       FROM answer a WHERE a.response_id = r.id),
      '[]'::json) AS answers
  FROM response r
`;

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

export async function getResponsesByForm(formId) {
  const { rows } = await db.query(
    `${RESPONSE_SELECT} WHERE r.form_id = $1 ORDER BY r.submitted_at DESC, r.id DESC`,
    [formId],
  );
  return rows;
}

export async function getResponseByIdAndForm(responseId, formId) {
  const {
    rows: [response],
  } = await db.query(`${RESPONSE_SELECT} WHERE r.id = $1 AND r.form_id = $2`, [
    responseId,
    formId,
  ]);
  return response;
}

// Aggregated results for each question of a form
export async function getFormResults(formId) {
  const {
    rows: [{ count }],
  } = await db.query(
    `SELECT COUNT(*)::int AS count 
     FROM response 
     WHERE form_id = $1`,
    [formId],
  );

  const { rows: questions } = await db.query(
    `SELECT 
        q.id, 
        q.label, 
        q.sort_order, 
        l.title AS question_type
     FROM question q 
     JOIN lookup l ON l.id = q.question_type_id
     WHERE q.form_id = $1 
     ORDER BY q.sort_order, q.id`,
    [formId],
  );

  const { rows: optionCounts } = await db.query(
    `SELECT 
        qo.question_id, 
        qo.id, qo.label, 
        COUNT(ao.answer_id)::int AS count
     FROM question_option qo
     JOIN question q ON q.id = qo.question_id 
                     AND q.form_id = $1
     LEFT JOIN answer_option ao ON ao.option_id = qo.id
     GROUP BY qo.id 
     ORDER BY qo.sort_order, qo.id`,
    [formId],
  );

  const { rows: answers } = await db.query(
    `SELECT 
        a.question_id, 
        a.text_value, 
        a.number_value, 
        a.date_value
     FROM answer a 
     JOIN response r ON r.id = a.response_id
     WHERE r.form_id = $1 
     ORDER BY r.submitted_at, a.id`,
    [formId],
  );

  //
  const results = questions.map((q) => {
    const own = answers.filter((a) => a.question_id === q.id);
    const result = {
      question_id: q.id,
      label: q.label,
      question_type: q.question_type,
    };
    switch (q.question_type) {
      case "Multiple Choice":
      case "Dropdown":
      case "Checkbox": {
        const options = optionCounts
          .filter((o) => o.question_id === q.id)
          .map(({ id, label, count }) => ({ id, label, count }));
        result.total_answers = own.length;
        result.options = options;
        break;
      }
      case "Scale": {
        const nums = own.map((a) => a.number_value).filter((n) => n !== null);
        const distribution = {};
        for (const n of nums) distribution[n] = (distribution[n] ?? 0) + 1;
        result.total_answers = nums.length;
        result.average = nums.length
          ? nums.reduce((s, n) => s + n, 0) / nums.length
          : null;
        result.min = nums.length ? Math.min(...nums) : null;
        result.max = nums.length ? Math.max(...nums) : null;
        result.distribution = distribution;
        break;
      }
      case "Calendar": {
        const values = own.map((a) => a.date_value).filter((v) => v !== null);
        result.total_answers = values.length;
        result.values = values;
        break;
      }
      default: {
        const values = own.map((a) => a.text_value).filter((v) => v !== null);
        result.total_answers = values.length;
        result.values = values;
      }
    }
    return result;
  });

  return { total_responses: count, questions: results };
}

// Creates a response with its answers in one call
export async function createResponseWithAnswers(formId, answers) {
  const responseId = await withTransaction(async () => {
    const response = await createResponse(formId);
    for (const {
      question_id,
      text,
      number,
      date,
      option_ids = [],
    } of answers) {
      const answer = await createAnswer(response.id, question_id, {
        text,
        number,
        date,
      });
      for (const optionId of option_ids) {
        await createAnswerOption(answer.id, optionId);
      }
    }
    return response.id;
  });
  return getResponseByIdAndForm(responseId, formId);
}
