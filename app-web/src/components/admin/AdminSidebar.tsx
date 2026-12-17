"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { adminLogout } from "@/lib/api/admin-client";
import { IconClose, IconDashboard, IconForm, IconLeads, IconLogout, IconUsers } from "./AdminNavIcons";
import { useAdminSession } from "./AdminSessionContext";
import styles from "./AdminSidebar.module.css";
const NAV = [
  { href: "/admin", label: "Dashboard", icon: IconDashboard, match: (p: string) => p === "/admin" },
  { href: "/admin/form", label: "Formulario", icon: IconForm, match: (p: string) => p === "/admin/form" },
  {
    href: "/admin/leads",
    label: "Solicitudes",
    icon: IconLeads,
    match: (p: string) => p === "/admin/leads" || p.startsWith("/admin/leads/"),
  },
  {
    href: "/admin/users",
    label: "Usuarios",
    icon: IconUsers,
    match: (p: string) => p === "/admin/users",
  },
] as const;

type AdminSidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const user = useAdminSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const displayName = user ? user.name?.trim() || user.email : "Cargando…";

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await adminLogout();
      window.location.replace("/admin/login");
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : "No se pudo cerrar sesión.");
      setLoggingOut(false);
    }
  }

  return (
  <aside
    id="admin-sidebar"
    className={`${styles.sidebar} ${open ? styles.sidebarOpen : ""}`}
    aria-label="Panel administrativo"
  >
    <button type="button" className={styles.closeBtn} aria-label="Cerrar menú" onClick={onClose}>
      <IconClose />
    </button>

    <div className={styles.head}>
      <div className={styles.logoWrap}>
        <BrandMark surface="dark" />
      </div>
      <div className={styles.userBlock}>
        <p className={styles.role}>Administrador</p>
        <p className={styles.userName} title={displayName}>
          {displayName}
        </p>
      </div>
    </div>

    <nav className={styles.nav} aria-label="Secciones">
      <ul className={styles.navList}>
        {NAV.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={onClose}
              >
                <Icon className={styles.navIcon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>

    <div className={styles.foot}>
      {logoutError ? (
        <p className={styles.logoutError} role="alert">
          {logoutError}
        </p>
      ) : null}
      <button
        type="button"
        className={styles.logout}
        disabled={loggingOut}
        aria-busy={loggingOut}
        onClick={() => void handleLogout()}
      >
        <IconLogout />
        {loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
    </div>
  </aside>
  );
}