import db from "#db/client";

// Create a new question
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
  INSERT INTO form
    (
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
  VALUES
    ($1,
    $2,
    $3,
    $4,
    $5,
    $6,
    NOW(),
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
