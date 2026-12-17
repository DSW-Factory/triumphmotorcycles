"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { adminLogout } from "@/lib/api/admin-client";
import { IconClose, IconDashboard, IconForm, IconLeads, IconLogout } from "./AdminNavIcons";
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
] as const;

type AdminSidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const user = useAdminSession();
  const displayName = user?.name?.trim() || user?.email || "—";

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
      <button
        type="button"
        className={styles.logout}
        onClick={() => void adminLogout().then(() => window.location.assign("/admin/login"))}
      >
        <IconLogout />
        Cerrar sesión
      </button>
    </div>
  </aside>
  );
}