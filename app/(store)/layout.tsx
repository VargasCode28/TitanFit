import { Suspense, type ReactNode } from "react";
import Intro from "@/app/intro/Intro";
import SessionShopNavbar from "@/app/layouts/SessionShopNavbar";
import SessionStorefrontProvider from "@/app/layouts/SessionStorefrontProvider";
import ShopNavbar from "@/app/layouts/ShopNavbar";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <Intro>
      <Suspense fallback={null}>
        <SessionStorefrontProvider>
          <Suspense fallback={<ShopNavbar />}>
            <SessionShopNavbar />
          </Suspense>
          {children}
        </SessionStorefrontProvider>
      </Suspense>
    </Intro>
  );
}
