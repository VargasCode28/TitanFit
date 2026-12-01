import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  getSessionCookieName,
  hashPassword,
  isEmailAlreadyRegistered,
  validateAuthConfiguration,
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
    return NextResponse.json({ error: "Ingresa un correo y una contraseña." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "La contraseña debe tener entre 8 y 128 caracteres." },
      { status: 400 },
    );
  }

  try {
    validateAuthConfiguration();
    const passwordHash = await hashPassword(password);
    const result = await getPool().query<AuthUser>(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email, passwordHash],
    );
    const user = result.rows[0];
    const response = NextResponse.json({ user }, { status: 201 });

    response.cookies.set(
      getSessionCookieName(),
      createSessionToken(user),
      getSessionCookieOptions(),
    );
    return response;
  } catch (error) {
    if (isEmailAlreadyRegistered(error)) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese correo electrónico." },
        { status: 409 },
      );
    }

    console.error("Error al crear una cuenta:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo conectar con la base de datos. Verifica la configuración e inténtalo nuevamente.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
