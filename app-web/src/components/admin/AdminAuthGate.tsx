"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminFetch, setAdminCsrfToken } from "@/lib/api/admin-client";
import styles from "@/app/admin/admin.module.css";
import { AdminSessionProvider, type AdminUser } from "./AdminSessionContext";

type MeResponse = {
  user: AdminUser;
  csrfToken?: string;
};

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "authed" | "guest">("loading");
  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    if (pathname === "/admin/login") {
      setState("authed");
      setUser(null);
      return;
    }
    void adminFetch<MeResponse>("/api/admin/auth/me")
      .then((data) => {
        if (data.csrfToken) {
          setAdminCsrfToken(data.csrfToken);
        }
        setUser(data.user);
        setState("authed");
      })
      .catch(() => {
        setAdminCsrfToken(undefined);
        setUser(null);
        setState("guest");
        router.replace("/admin/login");
      });
  }, [pathname, router]);

  if (pathname === "/admin/login") {
    return <AdminSessionProvider user={null}>{children}</AdminSessionProvider>;
  }

  if (state === "loading") {
    return <p className={styles.loadingBlock}>Verificando sesión…</p>;
  }

  if (state === "guest") {
    return null;
  }

  return <AdminSessionProvider user={user}>{children}</AdminSessionProvider>;
}