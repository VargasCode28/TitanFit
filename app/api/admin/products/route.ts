import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { isAdminUser } from "@/server/admin";
import { DatabaseConfigurationError, getPool } from "@/server/db";
import type { AdminProduct } from "@/app/types/product";

const MAX_INTEGER_VALUE = 2_147_483_647;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseImageUrl(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) return undefined;

  const imageUrl = value.trim();
  if (!imageUrl) return null;
  if (imageUrl.startsWith("/") && !imageUrl.startsWith("//")) return imageUrl;

  try {
    const parsedUrl = new URL(imageUrl);
    return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:"
      ? imageUrl
      : undefined;
  } catch {
    return undefined;
  }
}

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }

  try {
    if (!(await isAdminUser(sessionUser.id))) {
      return NextResponse.json({ error: "No tienes permiso para ver el panel." }, { status: 403 });
    }

    const result = await getPool().query<AdminProduct>(
      `SELECT
        id,
        name,
        description,
        price_clp AS "priceClp",
        cost_clp AS "costClp",
        stock,
        image_url AS "imageUrl",
        created_at AS "createdAt"
      FROM products
      ORDER BY created_at DESC`,
    );

    return NextResponse.json({ products: result.rows });
  } catch (error) {
    console.error("Error al cargar productos de administración:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudieron cargar los productos.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (
    !isRecord(body) ||
    typeof body.name !== "string" ||
    typeof body.description !== "string" ||
    typeof body.priceClp !== "number" ||
    !Number.isSafeInteger(body.priceClp) ||
    typeof body.costClp !== "number" ||
    !Number.isSafeInteger(body.costClp) ||
    typeof body.stock !== "number" ||
    !Number.isSafeInteger(body.stock)
  ) {
    return NextResponse.json({ error: "Revisa los datos del producto." }, { status: 400 });
  }

  const name = body.name.trim();
  const description = body.description.trim();
  const priceClp = body.priceClp;
  const costClp = body.costClp;
  const stock = body.stock;
  const imageUrl = parseImageUrl(body.imageUrl);

  if (
    name.length === 0 ||
    name.length > 120 ||
    description.length > 2000 ||
    priceClp <= 0 ||
    costClp < 0 ||
    stock < 0 ||
    priceClp > MAX_INTEGER_VALUE ||
    costClp > MAX_INTEGER_VALUE ||
    stock > MAX_INTEGER_VALUE ||
    imageUrl === undefined
  ) {
    return NextResponse.json({ error: "Revisa los datos del producto." }, { status: 400 });
  }

  try {
    if (!(await isAdminUser(sessionUser.id))) {
      return NextResponse.json({ error: "No tienes permiso para crear productos." }, { status: 403 });
    }

    const result = await getPool().query<AdminProduct>(
      `INSERT INTO products
        (name, description, price_clp, cost_clp, stock, image_url)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        name,
        description,
        price_clp AS "priceClp",
        cost_clp AS "costClp",
        stock,
        image_url AS "imageUrl",
        created_at AS "createdAt"`,
      [name, description, priceClp, costClp, stock, imageUrl],
    );

    return NextResponse.json({ product: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Error al crear el producto:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo guardar el producto.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
