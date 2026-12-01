import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieName,
  getSessionCookieOptions,
  getSessionUser,
  isEmailAlreadyRegistered,
  type AuthUser,
} from "@/server/auth";
import { DatabaseConfigurationError, getPool } from "@/server/db";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function PATCH(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.email !== "string") {
    return NextResponse.json({ error: "Ingresa un correo electrónico." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Ingresa un correo electrónico válido." },
      { status: 400 },
    );
  }

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
    }

    const result = await getPool().query<AuthUser>(
      "UPDATE users SET email = $1 WHERE id = $2 RETURNING id, email",
      [email, sessionUser.id],
    );
    const user = result.rows[0];

    if (!user) {
      return NextResponse.json({ error: "No se encontró la cuenta." }, { status: 404 });
    }

    const response = NextResponse.json({ user });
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

    console.error("Error al actualizar el correo de la cuenta:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo actualizar el correo. Inténtalo nuevamente.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (!isRecord(body) || body.confirmation !== "ELIMINAR") {
    return NextResponse.json(
      { error: "Escribe ELIMINAR para confirmar la eliminación." },
      { status: 400 },
    );
  }

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
    }

    const result = await getPool().query(
      "DELETE FROM users WHERE id = $1 RETURNING id",
      [sessionUser.id],
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "No se encontró la cuenta." }, { status: 404 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(getSessionCookieName(), "", {
      ...getSessionCookieOptions(),
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Error al eliminar la cuenta:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo eliminar la cuenta. Inténtalo nuevamente.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
