"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./AdminAlertDialog.module.css";

export type AdminAlertDialogProps = {
  open: boolean;
  title: string;
  message: string;
  variant?: "default" | "destructive" | "success" | "error";
  confirmLabel?: string;
  cancelLabel?: string;
  showCancel?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function AdminAlertDialog({
  open,
  title,
  message,
  variant = "default",
  confirmLabel = "Aceptar",
  cancelLabel = "Cancelar",
  showCancel = false,
  busy = false,
  onConfirm,
  onCancel,
}: AdminAlertDialogProps) {
  const titleId = useId();
  const messageId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        onCancel();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, busy, onCancel]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  const confirmClass =
    variant === "destructive"
      ? styles.btnDanger
      : variant === "error"
        ? styles.btnPrimary
        : styles.btnPrimary;

  return createPortal(
    <div className={styles.overlay} role="presentation" onMouseDown={busy ? undefined : onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className={styles.panel}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p id={messageId} className={styles.message}>
          {message}
        </p>
        <div className={styles.actions}>
          {showCancel ? (
            <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} disabled={busy} onClick={onCancel}>
              {cancelLabel}
            </button>
          ) : null}
          <button
            ref={confirmRef}
            type="button"
            className={`${styles.btn} ${confirmClass}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Procesando…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}