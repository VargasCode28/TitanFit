import "server-only";

import { getPool } from "./db";

export async function isAdminUser(userId: string): Promise<boolean> {
  const result = await getPool().query<{ is_admin: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM users WHERE id = $1 AND role = 'admin') AS is_admin",
    [userId],
  );
  return result.rows[0]?.is_admin === true;
}
