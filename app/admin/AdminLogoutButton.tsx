"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setError("");
    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }

      router.replace("/auth/login");
      router.refresh();
    } catch (logoutError) {
      console.error("Error al cerrar sesión desde administración:", logoutError);
      setError("No se pudo cerrar la sesión.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="tf-admin-sidebar__logout-wrap">
      <button
        className="tf-admin-sidebar__logout"
        disabled={isLoggingOut}
        onClick={logout}
        type="button"
      >
        {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
      </button>
      {error && (
        <p className="tf-admin-sidebar__logout-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
