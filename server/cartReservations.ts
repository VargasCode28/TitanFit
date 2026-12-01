import "server-only";

import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  getSessionCookieName,
  getSessionUser,
  getSessionUserFromToken,
} from "./auth";

export const CART_GUEST_COOKIE = "titanfit_cart_guest";
export const CART_RESERVATION_SECONDS = 15 * 60;

export type CartReservationOwner = {
  userId: string | null;
  guestId: string | null;
};

export function getCartReservationLockKey(
  owner: CartReservationOwner,
): string {
  return owner.userId ? `user:${owner.userId}` : `guest:${owner.guestId}`;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getCartReservationOwner(
  request?: NextRequest,
): Promise<CartReservationOwner> {
  const sessionUser = request
    ? getSessionUserFromToken(
        request.cookies.get(getSessionCookieName())?.value,
      )
    : await getSessionUser();
  if (sessionUser) {
    return { userId: sessionUser.id, guestId: null };
  }

  const cookieStore = request ? null : await cookies();
  const guestId = request
    ? request.cookies.get(CART_GUEST_COOKIE)?.value
    : cookieStore?.get(CART_GUEST_COOKIE)?.value;
  return {
    userId: null,
    guestId: guestId && UUID_PATTERN.test(guestId) ? guestId : null,
  };
}

export function getAvailableStockExpression(): string {
  return `GREATEST(
    p.stock - COALESCE((
      SELECT SUM(r.quantity)
      FROM product_reservations r
      WHERE r.product_id = p.id
        AND r.expires_at > now()
        AND NOT (
          r.user_id IS NOT DISTINCT FROM $1::uuid
          AND r.guest_id IS NOT DISTINCT FROM $2::uuid
        )
    ), 0),
    0
  )::integer`;
}
