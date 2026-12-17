"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { adminFetch } from "@/lib/api/admin-client";
import { AdminAlertDialog } from "@/components/admin/AdminAlertDialog";
import { useAdminSession } from "@/components/admin/AdminSessionContext";
import styles from "@/app/admin/admin.module.css";

type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
  active: boolean;
  createdAt: string;
  protected: boolean;
};

type ListResponse = {
  items: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
};

type UserFormState = {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
  role: "ADMIN";
  active: boolean;
};

const EMPTY_CREATE: UserFormState = {
  name: "",
  email: "",
  password: "",
  passwordConfirm: "",
  role: "ADMIN",
  active: true,
};

const ROLE_LABEL = "Administrador";

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function AdminUsersManager() {
  const session = useAdminSession();
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [busy, setBusy] = useState(false);

  const [editorMode, setEditorMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingProtected, setEditingProtected] = useState(false);
  const [form, setForm] = useState<UserFormState>(EMPTY_CREATE);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [alert, setAlert] = useState<{ title: string; message: string; variant?: "success" | "error" } | null>(
    null,
  );

  const pageSize = 20;
  const forbidden = session && session.role !== "ADMIN";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (q.trim()) params.set("q", q.trim());
    if (roleFilter) params.set("role", roleFilter);
    if (activeFilter) params.set("active", activeFilter);

    try {
      const data = await adminFetch<ListResponse>(`/api/admin/users?${params.toString()}`);
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar usuarios.");
    } finally {
      setLoading(false);
    }
  }, [page, q, roleFilter, activeFilter]);

  useEffect(() => {
    if (forbidden) return;
    void load();
  }, [load, forbidden]);

  function openCreate() {
    setForm(EMPTY_CREATE);
    setFormError("");
    setEditingId(null);
    setEditingProtected(false);
    setEditorMode("create");
  }

  function openEdit(user: AdminUserRow) {
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      passwordConfirm: "",
      role: user.role,
      active: user.active,
    });
    setFormError("");
    setEditingId(user.id);
    setEditingProtected(user.protected);
    setEditorMode("edit");
  }

  function closeEditor() {
    if (busy) return;
    setEditorMode(null);
    setEditingId(null);
    setFormError("");
  }

  function validateForm(isCreate: boolean): string | null {
    if (!form.name.trim()) return "El nombre es obligatorio.";
    if (!form.email.trim() || !validateEmail(form.email)) return "Ingresá un email válido.";
    if (isCreate) {
      if (form.password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
      if (form.password !== form.passwordConfirm) return "Las contraseñas no coinciden.";
    }
    return null;
  }

  async function submitForm() {
    const isCreate = editorMode === "create";
    const validation = validateForm(isCreate);
    if (validation) {
      setFormError(validation);
      return;
    }

    setBusy(true);
    setFormError("");
    try {
      if (isCreate) {
        await adminFetch("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            role: form.role,
            active: form.active,
          }),
        });
        setAlert({
          title: "Usuario creado",
          message: `${form.name.trim()} ya puede iniciar sesión si está activo.`,
          variant: "success",
        });
      } else if (editingId) {
        await adminFetch(`/api/admin/users/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            role: form.role,
            active: form.active,
          }),
        });
        setAlert({
          title: "Usuario actualizado",
          message: "Los cambios se guardaron en el sistema.",
          variant: "success",
        });
      }
      closeEditor();
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await adminFetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      setAlert({
        title: "Acceso revocado",
        message: `${deleteTarget.name} quedó inactivo y ya no puede ingresar al panel.`,
        variant: "success",
      });
      await load();
    } catch (err) {
      setDeleteTarget(null);
      setAlert({
        title: "No se pudo eliminar",
        message: err instanceof Error ? err.message : "Error de API",
        variant: "error",
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  if (forbidden) {
    return <p className={styles.error}>No tenés permiso para administrar usuarios.</p>;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section aria-labelledby="admin-users-title">
      <header className={styles.pageHeader}>
        <h1 id="admin-users-title" className={styles.pageTitle}>
          Usuarios
        </h1>
        <p className={styles.pageSubtitle}>
          Gestioná quién puede acceder al panel administrativo. Los usuarios inactivos conservan historial y auditoría.
        </p>
      </header>

      <div className={styles.usersToolbar}>
        <div className={styles.usersFilters}>
          <input
            className={styles.input}
            placeholder="Buscar por nombre o email…"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            aria-label="Buscar usuarios"
          />
          <select
            className={styles.input}
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            aria-label="Filtrar por rol"
          >
            <option value="">Todos los roles</option>
            <option value="ADMIN">{ROLE_LABEL}</option>
          </select>
          <select
            className={styles.input}
            value={activeFilter}
            onChange={(e) => {
              setPage(1);
              setActiveFilter(e.target.value);
            }}
            aria-label="Filtrar por estado"
          >
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>
        <button type="button" className={styles.button} disabled={busy} onClick={openCreate}>
          Crear usuario
        </button>
      </div>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className={styles.loadingBlock} aria-live="polite">
          Cargando usuarios…
        </p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Email</th>
                <th scope="col">Rol</th>
                <th scope="col">Estado</th>
                <th scope="col">Alta</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <p className={styles.emptyState}>No hay usuarios que coincidan con los filtros.</p>
                  </td>
                </tr>
              ) : (
                items.map((user) => {
                  const isSelf = session?.id === user.id;
                  const canDeactivate = user.active && !user.protected && !isSelf;
                  return (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{ROLE_LABEL}</td>
                      <td>
                        <span
                          className={`${styles.statusPill} ${user.active ? styles.statusPillActive : styles.statusPillInactive}`}
                        >
                          {user.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                      <td>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.rowAction}
                            disabled={busy}
                            onClick={() => openEdit(user)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`${styles.rowAction} ${styles.buttonDanger}`}
                            disabled={busy || !canDeactivate}
                            title={
                              user.protected
                                ? "Administrador principal protegido"
                                : isSelf
                                  ? "No podés eliminar tu propia cuenta"
                                  : !user.active
                                    ? "Ya está inactivo"
                                    : undefined
                            }
                            onClick={() => setDeleteTarget(user)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && total > pageSize ? (
        <div className={styles.usersActionsRow} style={{ marginTop: "1rem" }}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            disabled={page <= 1 || busy}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </button>
          <span className={styles.label}>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonSecondary}`}
            disabled={page >= totalPages || busy}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
          </button>
        </div>
      ) : null}

      {editorMode && typeof document !== "undefined"
        ? createPortal(
            <div className={styles.modalOverlay} role="presentation" onMouseDown={busy ? undefined : closeEditor}>
              <div
                className={styles.modalPanel}
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-editor-title"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <h2 id="user-editor-title" className={styles.modalTitle}>
                  {editorMode === "create" ? "Crear usuario" : "Editar usuario"}
                </h2>
                <CardStack>
                  <label>
                    Nombre completo
                    <input
                      className={styles.input}
                      value={form.name}
                      disabled={busy}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </label>
                  <label>
                    Email
                    <input
                      className={styles.input}
                      type="email"
                      value={form.email}
                      disabled={busy}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </label>
                  {editorMode === "create" ? (
                    <>
                      <label>
                        Contraseña
                        <input
                          className={styles.input}
                          type="password"
                          autoComplete="new-password"
                          value={form.password}
                          disabled={busy}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                      </label>
                      <label>
                        Confirmar contraseña
                        <input
                          className={styles.input}
                          type="password"
                          autoComplete="new-password"
                          value={form.passwordConfirm}
                          disabled={busy}
                          onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })}
                        />
                      </label>
                    </>
                  ) : null}
                  <label>
                    Rol
                    <select
                      className={styles.input}
                      value={form.role}
                      disabled
                      onChange={(e) => setForm({ ...form, role: e.target.value as "ADMIN" })}
                    >
                      <option value="ADMIN">{ROLE_LABEL}</option>
                    </select>
                  </label>
                  <label className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={form.active}
                      disabled={
                        busy ||
                        editingProtected ||
                        (editorMode === "edit" &&
                          Boolean(editingId && session?.id === editingId && form.active))
                      }
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    />
                    Usuario activo
                  </label>
                  {formError ? (
                    <p className={styles.error} role="alert">
                      {formError}
                    </p>
                  ) : null}
                  <FormActions>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonSecondary}`}
                      disabled={busy}
                      onClick={closeEditor}
                    >
                      Cancelar
                    </button>
                    <button type="button" className={styles.button} disabled={busy} onClick={() => void submitForm()}>
                      {busy ? "Guardando…" : "Guardar"}
                    </button>
                  </FormActions>
                </CardStack>
              </div>
            </div>,
            document.body,
          )
        : null}

      {deleteTarget ? (
        <AdminAlertDialog
          open
          title="¿Eliminar este usuario?"
          message={`Se revocará el acceso de «${deleteTarget.name}» (${deleteTarget.email}) al panel administrativo. El registro se conserva como inactivo; las solicitudes y auditoría histórica no se modifican.`}
          variant="destructive"
          confirmLabel="Eliminar usuario"
          cancelLabel="Cancelar"
          showCancel
          busy={deleteBusy}
          onCancel={() => {
            if (!deleteBusy) setDeleteTarget(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}

      {alert ? (
        <AdminAlertDialog
          open
          title={alert.title}
          message={alert.message}
          variant={alert.variant === "error" ? "error" : "success"}
          confirmLabel="Aceptar"
          onConfirm={() => setAlert(null)}
          onCancel={() => setAlert(null)}
        />
      ) : null}
    </section>
  );
}

function CardStack({ children }: { children: ReactNode }) {
  return <div className={styles.formStack}>{children}</div>;
}

function FormActions({ children }: { children: ReactNode }) {
  return <div className={styles.actionsRow}>{children}</div>;
}