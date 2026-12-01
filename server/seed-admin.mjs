import nextEnv from "@next/env";
import pg from "pg";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const connectionString = process.env.DATABASE_URL;

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
  console.error("Define ADMIN_EMAIL con el correo de una cuenta ya registrada.");
  process.exitCode = 1;
} else if (!connectionString) {
  console.error("Define DATABASE_URL en .env.local antes de ejecutar el seed.");
  process.exitCode = 1;
} else {
  const pool = new pg.Pool({ connectionString });

  try {
    const result = await pool.query(
      `UPDATE users
      SET role = 'admin'
      WHERE lower(email) = lower($1)
      RETURNING id`,
      [email],
    );

    if (result.rows.length === 0) {
      throw new Error(
        "No se encontró esa cuenta. Regístrala primero desde /auth/register.",
      );
    }

    console.log("Rol admin asignado correctamente.");
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "42703"
    ) {
      console.error("Falta la columna role. Ejecuta server/schema.sql primero.");
    } else {
      console.error(
        "No se pudo asignar el rol admin:",
        error instanceof Error ? error.message : error,
      );
    }
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
