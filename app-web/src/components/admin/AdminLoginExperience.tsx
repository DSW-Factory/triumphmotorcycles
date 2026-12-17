"use client";

import Link from "next/link";
import { FormEvent, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { adminFetch } from "@/lib/api/admin-client";
import formStyles from "@/components/LeadForm.module.css";
import { AdminLoginGauge } from "./AdminLoginGauge";
import { IconEye, IconEyeOff } from "./AdminLoginIcons";
import loginStyles from "./AdminLogin.module.css";

export function AdminLoginExperience() {
  const router = useRouter();
  const formId = useId();
  const emailId = `${formId}-email`;
  const passwordId = `${formId}-password`;
  const errorId = `${formId}-error`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await adminFetch("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos iniciar sesión.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`${loginStyles.page} ${loginStyles.dinScope}`}>
      <SiteHeader overlay />
      <main className={loginStyles.main}>
        <section className={loginStyles.section} aria-labelledby="admin-login-title">
          <AdminLoginGauge />
          <div className={loginStyles.centerWrap}>
            <div className={loginStyles.panel}>
              <header className={loginStyles.intro}>
                <span className={loginStyles.titleAccent} aria-hidden="true" />
                <h1 id="admin-login-title" className={loginStyles.loginTitle}>
                  Acceso administrativo
                </h1>
              </header>

              <form
                className={`${formStyles.form} ${loginStyles.form}`}
                onSubmit={onSubmit}
                aria-busy={loading}
                noValidate
              >
                {error ? (
                  <div
                    id={errorId}
                    className={`${formStyles.submitError} ${formStyles.fullWidth}`}
                    role="alert"
                    tabIndex={-1}
                  >
                    <p className={formStyles.submitErrorTitle}>No pudimos iniciar sesión</p>
                    <p>{error}</p>
                  </div>
                ) : null}

                <div className={`${formStyles.field} ${formStyles.fullWidth} ${loginStyles.field}`}>
                  <label className={`${formStyles.label} ${loginStyles.label}`} htmlFor={emailId}>
                    Correo electrónico
                    <span className={formStyles.required} aria-hidden="true">
                      {" "}
                      *
                    </span>
                  </label>
                  <input
                    id={emailId}
                    name="email"
                    className={`${formStyles.control} ${loginStyles.control}`}
                    type="email"
                    autoComplete="username"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    aria-required="true"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                  />
                </div>

                <div className={`${formStyles.field} ${formStyles.fullWidth} ${loginStyles.field}`}>
                  <label className={`${formStyles.label} ${loginStyles.label}`} htmlFor={passwordId}>
                    Contraseña
                    <span className={formStyles.required} aria-hidden="true">
                      {" "}
                      *
                    </span>
                  </label>
                  <div className={loginStyles.passwordField}>
                    <input
                      id={passwordId}
                      name="password"
                      className={`${formStyles.control} ${loginStyles.control} ${loginStyles.passwordControl}`}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      aria-required="true"
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                    />
                    <button
                      type="button"
                      className={loginStyles.passwordToggle}
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-pressed={showPassword}
                      aria-controls={passwordId}
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {showPassword ? <IconEyeOff /> : <IconEye />}
                    </button>
                  </div>
                </div>

                <div className={`${loginStyles.actions} ${formStyles.fullWidth}`}>
                  <button
                    type="submit"
                    className={`${formStyles.submit} ${loginStyles.submit}`}
                    aria-disabled={loading ? true : undefined}
                  >
                    {loading ? "Iniciando sesión…" : "Iniciar sesión"}
                  </button>
                  <Link href="/" className={loginStyles.backLink}>
                    Volver al sitio
                  </Link>
                </div>
                <p className="visually-hidden" role="status" aria-live="polite">
                  {loading ? "Iniciando sesión…" : ""}
                </p>
              </form>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter overlay />
    </div>
  );
}