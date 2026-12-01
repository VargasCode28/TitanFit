import { connection, NextResponse, type NextRequest } from "next/server";
import { DatabaseConfigurationError, getPool } from "@/server/db";
import { getAvailableStockExpression, getCartReservationOwner } from "@/server/cartReservations";
import type { StoreProduct } from "@/app/types/product";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const owner = await getCartReservationOwner(request);
    const result = await getPool().query<StoreProduct>(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price_clp AS "priceClp",
        ${getAvailableStockExpression()} AS stock,
        p.image_url AS "imageUrl"
      FROM products p
      WHERE p.is_active = true
      ORDER BY p.created_at DESC`,
      [owner.userId, owner.guestId],
    );

    return NextResponse.json({ products: result.rows });
  } catch (error) {
    console.error("Error al cargar los productos:", error);
    const message =
      error instanceof DatabaseConfigurationError
        ? error.message
        : "No se pudieron cargar los productos.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
