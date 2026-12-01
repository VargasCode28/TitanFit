import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  getSessionCookieName,
  validateAuthConfiguration,
  verifyPassword,
  type AuthUser,
} from "@/server/auth";
import { DatabaseConfigurationError, getPool } from "@/server/db";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "Ingresa tu correo y contraseña." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
  }

  if (password.length === 0 || password.length > 128) {
    return NextResponse.json({ error: "El correo o la contraseña no son correctos." }, { status: 401 });
  }

  try {
    validateAuthConfiguration();
    const result = await getPool().query<
      AuthUser & { password_hash: string; role: string }
    >(
      "SELECT id, email, password_hash, role FROM users WHERE email = $1",
      [email],
    );
    const user = result.rows[0];

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json(
        { error: "El correo o la contraseña no son correctos." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      user: { id: user.id, email: user.email, role: user.role },
    });
    response.cookies.set(
      getSessionCookieName(),
      createSessionToken(user),
      getSessionCookieOptions(),
    );
    return response;
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo conectar con la base de datos. Verifica la configuración e inténtalo nuevamente.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
