"use client";

import { createContext, useContext } from "react";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN";
};

const AdminSessionContext = createContext<AdminUser | null>(null);

export function AdminSessionProvider({
  user,
  children,
}: {
  user: AdminUser | null;
  children: React.ReactNode;
}) {
  return <AdminSessionContext.Provider value={user}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession() {
  return useContext(AdminSessionContext);
}