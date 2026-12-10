import db from "#db/client";
import withTransaction from "#db/transaction";

const PUBLISHED_ID = `(SELECT id FROM lookup WHERE category = 'form_status' AND title = 'Published')`;

// Create a new form. published_at is only stamped when created as Published.
export async function createForm(
  owner_user_id,
  title,
  description,
  status_id,
  site_bg_color,
  form_bg_color,
  userId,
) {
  const sql = `
  INSERT INTO form (
    owner_user_id,
    title,
    description,
    status_id,
    site_bg_color,
    form_bg_color,
    published_at,
    active,
    created_at,
    created_by,
    updated_at,
    updated_by)
  VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    $6,
    CASE WHEN $4::int = ${PUBLISHED_ID} THEN NOW() END,
    true,
    NOW(),
    $7,
    NOW(),
    $7)
  RETURNING *
  `;

  const {
    rows: [form],
  } = await db.query(sql, [
    owner_user_id,
    title,
    description,
    status_id,
    site_bg_color,
    form_bg_color,
    userId,
  ]);
  return form;
}

const FORM_WITH_COUNT = `
  SELECT f.*, 
         s.title AS status,
         (
            SELECT COUNT(*)::int 
            FROM response r 
            WHERE r.form_id = f.id
         ) AS response_count
  FROM form f 
  JOIN lookup s ON s.id = f.status_id
`;

export async function getFormsByOwner(userId) {
  const { rows } = await db.query(
    `${FORM_WITH_COUNT} WHERE f.owner_user_id = $1 ORDER BY f.updated_at DESC, f.id DESC`,
    [userId],
  );
  return rows;
}

// Includes owner_user_id for ownership checks
export async function getFormWithOwner(id) {
  const {
    rows: [form],
  } = await db.query(`${FORM_WITH_COUNT} WHERE f.id = $1`, [id]);
  return form;
}

export async function updateForm(
  id,
  { title, description, site_bg_color, form_bg_color, status_id },
  userId,
) {
  const sql = `
  UPDATE form SET
    title = $2,
    description = $3,
    site_bg_color = $4,
    form_bg_color = $5,
    status_id = $6,
    published_at = CASE
      WHEN $6::int = ${PUBLISHED_ID} THEN COALESCE(published_at, NOW())
      ELSE NULL 
      END,
    updated_at = NOW(),
    updated_by = $7
  WHERE id = $1
  `;
  await db.query(sql, [
    id,
    title,
    description,
    site_bg_color,
    form_bg_color,
    status_id,
    userId,
  ]);
  return getFormWithOwner(id);
}

export async function setFormStatus(id, statusId, userId) {
  const sql = `
  UPDATE form SET
    status_id = $2,
    published_at = CASE WHEN $2::int = ${PUBLISHED_ID} THEN NOW() 
                   END,
    updated_at = NOW(),
    updated_by = $3
  WHERE id = $1
  `;
  await db.query(sql, [id, statusId, userId]);
  return getFormWithOwner(id);
}

// Deletes a form and everything under it (the schema has no ON DELETE CASCADE)
export async function deleteFormCascade(id) {
  await withTransaction(async () => {
    await db.query(
      `DELETE FROM answer_option WHERE answer_id IN (
          SELECT a.id 
          FROM answer a 
          JOIN response r ON r.id = a.response_id 
          WHERE r.form_id = $1
       )`,
      [id],
    );
    await db.query(
      `DELETE FROM answer 
       WHERE response_id IN (
          SELECT id FROM response WHERE form_id = $1
       )`,
      [id],
    );
    await db.query(`DELETE FROM response WHERE form_id = $1`, [id]);
    await db.query(
      `DELETE FROM question_option 
       WHERE question_id IN (
          SELECT id FROM question WHERE form_id = $1
        )`,
      [id],
    );
    await db.query(`DELETE FROM question WHERE form_id = $1`, [id]);
    await db.query(`DELETE FROM form WHERE id = $1`, [id]);
  });
}

// Copies a form, its questions and options (no responses) as a new Draft
export async function duplicateForm(id, userId) {
  const newId = await withTransaction(async () => {
    const {
      rows: [copy],
    } = await db.query(
      `INSERT INTO form
         (owner_user_id, title, description, status_id, site_bg_color, form_bg_color,
          published_at, active, created_at, created_by, updated_at, updated_by)
       SELECT $2, 'Copy of ' || title, description,
         (SELECT id FROM lookup WHERE category = 'form_status' AND title = 'Draft'),
         site_bg_color, form_bg_color, NULL, true, NOW(), $2, NOW(), $2
       FROM form WHERE id = $1
       RETURNING id`,
      [id, userId],
    );

    const { rows: questions } = await db.query(
      `SELECT * FROM question WHERE form_id = $1 ORDER BY sort_order, id`,
      [id],
    );
    for (const q of questions) {
      const {
        rows: [newQ],
      } = await db.query(
        `INSERT INTO question
           (form_id, question_type_id, label, is_required, sort_order, scale_min, scale_max,
            low_label, high_label, active, created_at, created_by, updated_at, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,NOW(),$10,NOW(),$10)
         RETURNING id`,
        [
          copy.id,
          q.question_type_id,
          q.label,
          q.is_required,
          q.sort_order,
          q.scale_min,
          q.scale_max,
          q.low_label,
          q.high_label,
          userId,
        ],
      );
      await db.query(
        `INSERT INTO question_option
           (question_id, label, sort_order, active, created_at, created_by, updated_at, updated_by)
         SELECT $2, label, sort_order, true, NOW(), $3, NOW(), $3
         FROM question_option WHERE question_id = $1`,
        [q.id, newQ.id, userId],
      );
    }
    return copy.id;
  });
  return getFormWithOwner(newId);
}

// A form only if it is Published (public view); owner/audit columns omitted
export async function getPublishedForm(id) {
  const sql = `
  SELECT 
      f.id, 
      f.title, 
      f.description, 
      f.site_bg_color, 
      f.form_bg_color,
      f.published_at, 
      l.title AS status
  FROM form f
  JOIN lookup l ON l.id = f.status_id
  WHERE f.id = $1 AND f.status_id = ${PUBLISHED_ID}
  `;
  const {
    rows: [form],
  } = await db.query(sql, [id]);
  return form;
}
