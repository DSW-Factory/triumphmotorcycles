"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminAuthGate } from "./AdminAuthGate";
import { adminLogout } from "@/lib/api/admin-client";
import styles from "@/app/admin/admin.module.css";

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";

  if (isLogin) {
    return <AdminAuthGate>{children}</AdminAuthGate>;
  }

  return (
    <div className={styles.shell}>
      <div className={styles.inner}>
        <header className={styles.header}>
            <p className={styles.brand}>Triumph Admin</p>
            <nav className={styles.nav} aria-label="Administración">
              <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}>
                Dashboard
              </Link>
              <Link href="/admin/form" aria-current={pathname === "/admin/form" ? "page" : undefined}>
                Formulario
              </Link>
              <Link href="/admin/leads" aria-current={pathname.startsWith("/admin/leads") ? "page" : undefined}>
                Solicitudes
              </Link>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonSecondary}`}
                onClick={() => void adminLogout().then(() => window.location.assign("/admin/login"))}
              >
                Cerrar sesión
              </button>
            </nav>
          </header>
        <AdminAuthGate>{children}</AdminAuthGate>
      </div>
    </div>
  );
}