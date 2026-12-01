import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSessionUser } from "@/server/auth";
import { isAdminUser } from "@/server/admin";
import AdminLogoutButton from "./AdminLogoutButton";
import "./admin.css";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/auth/login");
  }

  if (!(await isAdminUser(sessionUser.id))) {
    return (
      <main className="tf-admin-denied">
        <p className="tf-admin__eyebrow">TITANFIT / ACCESO RESTRINGIDO</p>
        <h1>Tu cuenta todavía no tiene acceso de administrador.</h1>
        <p>Aplica el esquema y ejecuta el seed para habilitar el panel.</p>
        <Link className="tf-admin-denied__link" href="/">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  return (
    <div className="tf-admin-shell">
      <aside className="tf-admin-sidebar">
        <Link aria-label="TitanFit administración" className="tf-admin-sidebar__brand" href="/admin">
          <span>TITAN</span>
          <strong>FIT</strong>
          <small>ADMIN</small>
        </Link>
        <nav aria-label="Navegación de administración" className="tf-admin-sidebar__nav">
          <Link className="tf-admin-sidebar__link" href="/admin">
            Panel
          </Link>
          <Link
            className="tf-admin-sidebar__link"
            href="/admin#admin-products-title"
          >
            Productos
          </Link>
        </nav>
        <p className="tf-admin-sidebar__account">{sessionUser.email}</p>
        <AdminLogoutButton />
      </aside>
      <div className="tf-admin-shell__content">{children}</div>
    </div>
  );
}
