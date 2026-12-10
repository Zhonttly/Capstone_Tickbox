import db from "#db/client";

// Create a new lookup record
export async function createLookup(category, title, sort_order, userId) {
  const sql = `
  INSERT INTO lookup
    (category,
    title, 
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
    rows: [lookup],
  } = await db.query(sql, [category, title, sort_order, userId]);
  return lookup;
}

// Find a lookup by category and (case-insensitive) title
export async function getLookup(category, title) {
  const {
    rows: [lookup],
  } = await db.query(
    `SELECT * 
     FROM lookup 
     WHERE category = $1 
       AND LOWER(title) = LOWER($2)`,
    [category, title],
  );
  return lookup;
}

// Find a lookup by id within a category
export async function getLookupById(category, id) {
  const {
    rows: [lookup],
  } = await db.query(`SELECT * FROM lookup WHERE category = $1 AND id = $2`, [
    category,
    id,
  ]);
  return lookup;
}
