import pool from "../config/db.js";

export async function createUser(username, passwordHash) {
  const result = await pool.query(
    `
        INSERT INTO users
        (username, password_hash, role)
        VALUES ($1, $2, 'buyer')
        RETURNING *`,
    [username, passwordHash],
  );
  return result.rows[0];
}

export async function getUserByUsername(username) {
  const result = await pool.query(
    `
        SELECT *
        FROM users
        WHERE username = $1`,
    [username],
  );
  return result.rows[0];
}
