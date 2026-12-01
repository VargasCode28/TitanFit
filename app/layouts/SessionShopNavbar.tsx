import { getSessionUser } from "@/server/auth";
import ShopNavbar from "./ShopNavbar";




export default async function SessionShopNavbar() {
  const sessionUser = await getSessionUser();
  return (
    <ShopNavbar
      key={sessionUser?.id ?? "anonymous"}
      userEmail={sessionUser?.email ?? null}
    />
  );
}
