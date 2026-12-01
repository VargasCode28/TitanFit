import "server-only";

import { cookies } from "next/headers";
import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { getPool } from "./db";

const SESSION_COOKIE_NAME = "titanfit_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;
const PASSWORD_HASH_LENGTH = 64;

export type AuthUser = {
  id: string;
  email: string;
};

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "El servidor no está configurado. Define AUTH_SECRET con al menos 32 caracteres.",
    );
  }

  return secret;
}

export function validateAuthConfiguration(): void {
  getAuthSecret();
  getPool();
}

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, PASSWORD_HASH_LENGTH, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derivePassword(password, salt);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [algorithm, saltHex, hashHex] = storedHash.split("$");
  if (
    algorithm !== "scrypt" ||
    !/^[a-f0-9]{32}$/i.test(saltHex ?? "") ||
    !/^[a-f0-9]{128}$/i.test(hashHex ?? "")
  ) {
    return false;
  }

  const expectedHash = Buffer.from(hashHex, "hex");
  const actualHash = await derivePassword(password, Buffer.from(saltHex, "hex"));
  return timingSafeEqual(actualHash, expectedHash);
}

export function createSessionToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      email: user.email,
      expiresAt: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function isSessionUser(value: unknown): value is AuthUser & { expiresAt: number } {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Record<string, unknown>;

  return (
    typeof session.id === "string" &&
    typeof session.email === "string" &&
    typeof session.expiresAt === "number" &&
    session.expiresAt > Math.floor(Date.now() / 1000)
  );
}

function verifySessionToken(token: string): AuthUser | null {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  try {
    const expectedSignature = createHmac("sha256", getAuthSecret())
      .update(payload)
      .digest();
    const receivedSignature = Buffer.from(signature, "base64url");

    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return null;
    }

    const session: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (!isSessionUser(session)) return null;

    return { id: session.id, email: session.email };
  } catch {
    return null;
  }
}

export function getSessionUserFromToken(
  token: string | undefined,
): AuthUser | null {
  return token ? verifySessionToken(token) : null;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  return getSessionUserFromToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  );
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}

export function getSessionCookieName(): string {
  return SESSION_COOKIE_NAME;
}


export function isEmailAlreadyRegistered(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}
