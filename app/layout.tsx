import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./style/auth.css";
import "./intro/intro.css";
import "./style/shop-home.css";
import "./style/shop-navbar.css";

export const metadata: Metadata = {
  title: "TitanFit | Tienda",
  description: "Tienda online de TitanFit",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
