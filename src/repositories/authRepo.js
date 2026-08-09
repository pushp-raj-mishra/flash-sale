import bcrypt from "bcrypt";

export async function verifyUserLogin(username, password, dbClient) {
  const result = await dbClient.query(
    `
    SELECT id, username, password_hash, role
    FROM users
    WHERE username = $1`,
    [username],
  );
  if (result.rows.length === 0) {
    return null;
  }
  const user = result.rows[0];
  const isValidPassword = await bcrypt.compare(password, user.password_hash);

  if (!isValidPassword) {
    return null;
  }
  return {
    id: user.id,
    username: user.username,
    role: user.role,
  };
}
