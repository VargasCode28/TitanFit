import type { Metadata } from "next";
import Admin from "./admin";

export const instant = false;
export const metadata: Metadata = {
  title: "TitanFit | Administración",
  description: "Panel de administración de TitanFit",
};

export default function AdminPage() {
  return <Admin />;
}
