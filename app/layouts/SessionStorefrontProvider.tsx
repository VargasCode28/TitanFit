import type { ReactNode } from "react";
import { getSessionUser } from "@/server/auth";
import { StorefrontProvider } from "@/app/shop/StorefrontContext";

export default async function SessionStorefrontProvider({
  children,
}: {
  children: ReactNode;
}) {
  const sessionUser = await getSessionUser();

  return (
    <StorefrontProvider key={sessionUser?.id ?? "guest"}>
      {children}
    </StorefrontProvider>
  );
}
