"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "@/app/admin/admin.module.css";

type MeResponse = {
  user: { id: string; email: string; name: string };
};

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "authed" | "guest">("loading");

  useEffect(() => {
    if (pathname === "/admin/login") {
      setState("authed");
      return;
    }
    void adminFetch<MeResponse>("/api/admin/auth/me")
      .then(() => setState("authed"))
      .catch(() => {
        setState("guest");
        router.replace("/admin/login");
      });
  }, [pathname, router]);

  if (pathname === "/admin/login") {
    return children;
  }

  if (state === "loading") {
    return <p className={styles.label}>Verificando sesión…</p>;
  }

  if (state === "guest") {
    return null;
  }

  return children;
}