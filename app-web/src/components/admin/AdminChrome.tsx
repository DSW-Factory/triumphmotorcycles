"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminAuthGate } from "./AdminAuthGate";
import { AdminSidebar } from "./AdminSidebar";
import { IconMenu } from "./AdminNavIcons";
import styles from "@/app/admin/admin.module.css";

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  if (isLogin) {
    return <AdminAuthGate>{children}</AdminAuthGate>;
  }

  return (
    <AdminAuthGate>
      <div className={styles.appShell}>
        <AdminSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        {menuOpen ? (
          <button
            type="button"
            className={styles.sidebarBackdrop}
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
          />
        ) : null}
        <div className={styles.mainColumn}>
          <header className={styles.mobileBar}>
            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="admin-sidebar"
              onClick={() => setMenuOpen(true)}
            >
              <IconMenu />
              <span>Menú</span>
            </button>
          </header>
          <main className={styles.content}>{children}</main>
        </div>
      </div>
    </AdminAuthGate>
  );
}