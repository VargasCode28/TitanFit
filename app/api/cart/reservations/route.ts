import { randomUUID } from "node:crypto";
import { connection, NextResponse, type NextRequest } from "next/server";
import {
  CART_GUEST_COOKIE,
  CART_RESERVATION_SECONDS,
  getAvailableStockExpression,
  getCartReservationLockKey,
  getCartReservationOwner,
} from "@/server/cartReservations";
import { DatabaseConfigurationError, getPool } from "@/server/db";
import type { StoreProduct } from "@/app/types/product";
import type { PoolClient } from "pg";

type ReservationRow = StoreProduct & {
  quantity: number;
  expiresAt: string;
};

type ProductRow = StoreProduct & {
  isActive: boolean;
};

type ReservationOperation = "add" | "decrease" | "remove";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function withGuestCookie(response: NextResponse, guestId: string | null) {
  if (guestId) {
    response.cookies.set(CART_GUEST_COOKIE, guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

function reservationSqlForOwner(owner: {
  userId: string | null;
  guestId: string | null;
}) {
  if (owner.userId) {
    return {
      upsert: `INSERT INTO product_reservations
          (user_id, product_id, quantity, expires_at)
        VALUES ($1, $2, $3, now() + ($4 * interval '1 second'))
        ON CONFLICT (user_id, product_id) WHERE user_id IS NOT NULL
        DO UPDATE SET quantity = EXCLUDED.quantity, expires_at = EXCLUDED.expires_at`,
      ownerId: owner.userId,
    };
  }

  return {
    upsert: `INSERT INTO product_reservations
        (guest_id, product_id, quantity, expires_at)
      VALUES ($1, $2, $3, now() + ($4 * interval '1 second'))
      ON CONFLICT (guest_id, product_id) WHERE guest_id IS NOT NULL
      DO UPDATE SET quantity = EXCLUDED.quantity, expires_at = EXCLUDED.expires_at`,
    ownerId: owner.guestId,
  };
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const owner = await getCartReservationOwner(request);
    if (!owner.userId && !owner.guestId) {
      return NextResponse.json({ reservations: [] });
    }

    const result = await getPool().query<ReservationRow>(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price_clp AS "priceClp",
        ${getAvailableStockExpression()} AS stock,
        p.image_url AS "imageUrl",
        r.quantity,
        r.expires_at AS "expiresAt"
      FROM product_reservations r
      JOIN products p ON p.id = r.product_id
      WHERE r.user_id IS NOT DISTINCT FROM $1::uuid
        AND r.guest_id IS NOT DISTINCT FROM $2::uuid
        AND r.expires_at > now()
        AND p.is_active = true
      ORDER BY r.created_at`,
      [owner.userId, owner.guestId],
    );

    return NextResponse.json({
      reservations: result.rows.map(({ quantity, expiresAt, ...product }) => ({
        product,
        quantity,
        expiresAt,
      })),
    });
  } catch (error) {
    console.error("Error al cargar las reservas del carrito:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo cargar el carrito.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (
    !isRecord(body) ||
    typeof body.productId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.productId) ||
    !["add", "decrease", "remove"].includes(String(body.operation))
  ) {
    return NextResponse.json(
      { error: "La solicitud no es válida." },
      { status: 400 },
    );
  }

  const operation = body.operation as ReservationOperation;
  const guestOwner = await getCartReservationOwner();
  const guestId =
    guestOwner.userId || guestOwner.guestId ? guestOwner.guestId : randomUUID();
  const owner = {
    userId: guestOwner.userId,
    guestId: guestOwner.userId ? null : guestId,
  };
  const shouldSetGuestCookie = !owner.userId && !guestOwner.guestId;

  let client: PoolClient | undefined;
  try {
    await getPool().query(
      "DELETE FROM product_reservations WHERE expires_at <= now()",
    );
    client = await getPool().connect();
    await client.query("BEGIN");
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
      [getCartReservationLockKey(owner)],
    );

    const productResult = await client.query<ProductRow>(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price_clp AS "priceClp",
        p.stock,
        p.image_url AS "imageUrl",
        p.is_active AS "isActive"
      FROM products p
      WHERE p.id = $1
      FOR UPDATE`,
      [body.productId],
    );
    const product = productResult.rows[0];
    if (!product || !product.isActive) {
      await client.query("ROLLBACK");
      return withGuestCookie(
        NextResponse.json(
          { error: "Este producto ya no está disponible." },
          { status: 404 },
        ),
        shouldSetGuestCookie ? guestId : null,
      );
    }

    const existingResult = await client.query<{ quantity: number }>(
      `SELECT quantity
      FROM product_reservations
      WHERE product_id = $1
        AND user_id IS NOT DISTINCT FROM $2::uuid
        AND guest_id IS NOT DISTINCT FROM $3::uuid
        AND expires_at > now()
      FOR UPDATE`,
      [product.id, owner.userId, owner.guestId],
    );
    const currentQuantity = existingResult.rows[0]?.quantity ?? 0;
    const otherReservationsResult = await client.query<{ quantity: string | null }>(
      `SELECT SUM(quantity) AS quantity
      FROM product_reservations
      WHERE product_id = $1
        AND expires_at > now()
        AND NOT (
          user_id IS NOT DISTINCT FROM $2::uuid
          AND guest_id IS NOT DISTINCT FROM $3::uuid
        )`,
      [product.id, owner.userId, owner.guestId],
    );
    const otherReservations = Number(
      otherReservationsResult.rows[0]?.quantity ?? 0,
    );
    const maxQuantity = Math.max(0, product.stock - otherReservations);
    const nextQuantity =
      operation === "add"
        ? currentQuantity + 1
        : operation === "decrease"
          ? Math.max(0, currentQuantity - 1)
          : 0;

    if (operation === "add" && nextQuantity > maxQuantity) {
      await client.query("ROLLBACK");
      return withGuestCookie(
        NextResponse.json(
          {
            error: "No queda stock disponible para este producto.",
            product: { ...product, stock: maxQuantity },
            reservation:
              currentQuantity > 0 ? { quantity: currentQuantity } : null,
          },
          { status: 409 },
        ),
        shouldSetGuestCookie ? guestId : null,
      );
    }

    const quantity = Math.min(nextQuantity, maxQuantity);
    if (quantity === 0) {
      await client.query(
        `DELETE FROM product_reservations
        WHERE product_id = $1
          AND user_id IS NOT DISTINCT FROM $2::uuid
          AND guest_id IS NOT DISTINCT FROM $3::uuid`,
        [product.id, owner.userId, owner.guestId],
      );
    } else {
      const ownerSql = reservationSqlForOwner(owner);
      await client.query(ownerSql.upsert, [
        ownerSql.ownerId,
        product.id,
        quantity,
        CART_RESERVATION_SECONDS,
      ]);
    }

    await client.query("COMMIT");
    const response = NextResponse.json({
      product: { ...product, stock: maxQuantity },
      reservation: quantity > 0 ? { quantity } : null,
      availableStock: Math.max(0, maxQuantity - quantity),
      expiresInSeconds: quantity > 0 ? CART_RESERVATION_SECONDS : null,
    });
    return withGuestCookie(response, shouldSetGuestCookie ? guestId : null);
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch((rollbackError: unknown) => {
        console.error("No se pudo revertir la reserva del carrito:", rollbackError);
      });
    }
    console.error("Error al actualizar la reserva del carrito:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudo actualizar el carrito.";
    return withGuestCookie(
      NextResponse.json({ error: message }, { status: 503 }),
      shouldSetGuestCookie ? guestId : null,
    );
  } finally {
    client?.release();
  }
}
