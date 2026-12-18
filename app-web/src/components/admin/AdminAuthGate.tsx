"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminFetch, setAdminCsrfToken } from "@/lib/api/admin-client";
import {
  clearCachedAdminSession,
  isAdminSessionCacheFresh,
  readCachedAdminSession,
  writeCachedAdminSession,
} from "@/lib/api/admin-session-store";
import styles from "@/app/admin/admin.module.css";
import { AdminSessionProvider, type AdminUser } from "./AdminSessionContext";

type MeResponse = {
  user: AdminUser;
  csrfToken?: string;
};

async function fetchAdminMe(): Promise<MeResponse> {
  return adminFetch<MeResponse>("/api/admin/auth/me");
}

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginRoute = pathname === "/admin/login";
  const cached = readCachedAdminSession();
  const [state, setState] = useState<"loading" | "authed" | "guest">(() => {
    if (isLoginRoute) return "authed";
    return cached && isAdminSessionCacheFresh() ? "authed" : "loading";
  });
  const [user, setUser] = useState<AdminUser | null>(() =>
    !isLoginRoute && cached && isAdminSessionCacheFresh() ? cached.user : null,
  );
  const validateSeq = useRef(0);

  useEffect(() => {
    if (isLoginRoute) {
      clearCachedAdminSession();
      setState("authed");
      setUser(null);
      return;
    }

    const cachedNow = readCachedAdminSession();
    if (cachedNow && isAdminSessionCacheFresh()) {
      if (cachedNow.csrfToken) {
        setAdminCsrfToken(cachedNow.csrfToken);
      }
      setUser(cachedNow.user);
      setState("authed");
      return;
    }

    const seq = ++validateSeq.current;
    setState((prev) => (prev === "authed" && user ? prev : "loading"));

    void fetchAdminMe()
      .then((data) => {
        if (seq !== validateSeq.current) return;
        if (data.csrfToken) {
          setAdminCsrfToken(data.csrfToken);
        }
        writeCachedAdminSession(data.user, data.csrfToken);
        setUser(data.user);
        setState("authed");
      })
      .catch(() => {
        if (seq !== validateSeq.current) return;
        setAdminCsrfToken(undefined);
        clearCachedAdminSession();
        setUser(null);
        setState("guest");
        router.replace("/admin/login");
      });
  }, [isLoginRoute, router]);

  if (isLoginRoute) {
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