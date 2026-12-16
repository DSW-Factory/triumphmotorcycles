import type { Metadata } from "next";
import Link from "next/link";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "Administración | Triumph Argentina",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <p className={styles.brand}>Triumph Admin</p>
          <nav className={styles.nav} aria-label="Administración">
            <Link href="/admin">Dashboard</Link>
            <Link href="/admin/form">Formulario</Link>
            <Link href="/admin/leads">Solicitudes</Link>
            <Link href="/admin/login">Sesión</Link>
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}