import { connection, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import {
  getCartReservationLockKey,
  getCartReservationOwner,
} from "@/server/cartReservations";
import { DatabaseConfigurationError, getPool } from "@/server/db";

type CheckoutMode = "demo" | "purchase";
type PaymentMethod = "webpay_simulado" | "transferencia_simulada";

type ReservationRow = {
  productId: string;
  quantity: number;
};

type ProductRow = {
  id: string;
  name: string;
  priceClp: number;
  stock: number;
  isActive: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCheckoutMode(value: unknown): value is CheckoutMode {
  return value === "demo" || value === "purchase";
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    value === "webpay_simulado" || value === "transferencia_simulada"
  );
}

function isMissingDatabaseTable(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "42P01"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La solicitud no es válida." },
      { status: 400 },
    );
  }

  if (
    !isRecord(body) ||
    !isCheckoutMode(body.mode) ||
    !isPaymentMethod(body.paymentMethod)
  ) {
    return NextResponse.json(
      { error: "Selecciona un método de pago y una modalidad válidos." },
      { status: 400 },
    );
  }

  await connection();

  const owner = await getCartReservationOwner();
  if (!owner.userId && !owner.guestId) {
    return NextResponse.json(
      { error: "No se encontró un carrito activo para confirmar." },
      { status: 409 },
    );
  }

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

    const initialReservations = await client.query<ReservationRow>(
      `SELECT product_id AS "productId"
      FROM product_reservations
      WHERE user_id IS NOT DISTINCT FROM $1::uuid
        AND guest_id IS NOT DISTINCT FROM $2::uuid
        AND expires_at > clock_timestamp()
      ORDER BY product_id`,
      [owner.userId, owner.guestId],
    );
    const productIds = initialReservations.rows.map(
      ({ productId }) => productId,
    );
    if (productIds.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "El carrito está vacío o sus reservas vencieron." },
        { status: 409 },
      );
    }

    const productResult = await client.query<ProductRow>(
      `SELECT
        id,
        name,
        price_clp AS "priceClp",
        stock,
        is_active AS "isActive"
      FROM products
      WHERE id = ANY($1::uuid[])
      ORDER BY id
      FOR UPDATE`,
      [productIds],
    );
    const productsById = new Map(
      productResult.rows.map((product) => [product.id, product]),
    );

    const reservationsResult = await client.query<ReservationRow>(
      `SELECT
        product_id AS "productId",
        quantity
      FROM product_reservations
      WHERE user_id IS NOT DISTINCT FROM $1::uuid
        AND guest_id IS NOT DISTINCT FROM $2::uuid
        AND expires_at > clock_timestamp()
      ORDER BY product_id
      FOR UPDATE`,
      [owner.userId, owner.guestId],
    );
    const reservations = reservationsResult.rows;
    if (
      reservations.length === 0 ||
      reservations.some(({ productId }) => !productsById.has(productId))
    ) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        {
          error:
            "El carrito cambió mientras se confirmaba. Vuelve a revisarlo e inténtalo otra vez.",
        },
        { status: 409 },
      );
    }

    const inactiveProduct = reservations.some(
      ({ productId }) => !productsById.get(productId)?.isActive,
    );
    if (inactiveProduct) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Un producto del carrito ya no está disponible." },
        { status: 409 },
      );
    }

    let totalClp = 0;
    for (const reservation of reservations) {
      const product = productsById.get(reservation.productId);
      if (!product) continue;

      if (body.mode === "purchase" && product.stock < reservation.quantity) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          {
            error: `No queda stock suficiente de ${product.name}. Ajusta tu carrito antes de continuar.`,
          },
          { status: 409 },
        );
      }

      totalClp += product.priceClp * reservation.quantity;
    }

    let orderId: string | null = null;
    if (body.mode === "purchase") {
      const orderResult = await client.query<{ id: string }>(
        `INSERT INTO orders
          (user_id, guest_id, payment_method, status, total_clp)
        VALUES ($1, $2, $3, 'simulado', $4)
        RETURNING id`,
        [owner.userId, owner.guestId, body.paymentMethod, totalClp],
      );
      orderId = orderResult.rows[0].id;

      for (const reservation of reservations) {
        const product = productsById.get(reservation.productId);
        if (!product) continue;

        await client.query(
          `INSERT INTO order_items
            (order_id, product_id, product_name, unit_price_clp, quantity, line_total_clp)
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            orderId,
            product.id,
            product.name,
            product.priceClp,
            reservation.quantity,
            product.priceClp * reservation.quantity,
          ],
        );

        const stockResult = await client.query(
          `UPDATE products
          SET stock = stock - $2
          WHERE id = $1 AND stock >= $2`,
          [product.id, reservation.quantity],
        );
        if (stockResult.rowCount !== 1) {
          throw new Error(
            `No se pudo actualizar el stock del producto ${product.id}.`,
          );
        }
      }
    }

    await client.query(
      `DELETE FROM product_reservations
      WHERE user_id IS NOT DISTINCT FROM $1::uuid
        AND guest_id IS NOT DISTINCT FROM $2::uuid`,
      [owner.userId, owner.guestId],
    );

    const stockResult = await client.query<{ id: string; stock: number }>(
      `SELECT
        p.id,
        GREATEST(
          p.stock - COALESCE((
            SELECT SUM(r.quantity)
            FROM product_reservations r
            WHERE r.product_id = p.id
              AND r.expires_at > now()
          ), 0),
          0
        )::integer AS stock
      FROM products p
      WHERE p.id = ANY($1::uuid[])`,
      [productIds],
    );

    await client.query("COMMIT");
    return NextResponse.json({
      mode: body.mode,
      orderId,
      totalClp,
      productStocks: stockResult.rows,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch((rollbackError: unknown) => {
        console.error("No se pudo revertir la confirmación simulada:", rollbackError);
      });
    }
    console.error("Error al confirmar el checkout simulado:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : isMissingDatabaseTable(error)
          ? "Faltan tablas del checkout en la base de datos. Aplica server/schema.sql e inténtalo otra vez."
        : "No se pudo confirmar la simulación. Inténtalo otra vez.";
    return NextResponse.json({ error: message }, { status: 503 });
  } finally {
    client?.release();
  }
}
