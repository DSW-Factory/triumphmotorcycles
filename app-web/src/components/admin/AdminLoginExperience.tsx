"use client";

import Link from "next/link";
import { type CSSProperties, FormEvent, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { withBasePath } from "@/config/site";
import { adminFetch } from "@/lib/api/admin-client";
import formStyles from "@/components/LeadForm.module.css";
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
    <div className={loginStyles.page}>
      <SiteHeader />
      <main
        className={loginStyles.main}
        style={
          {
            "--login-bg-image": `url(${withBasePath("/images/admin-login-bg.jpg")})`,
          } as CSSProperties
        }
      >
        <section className={loginStyles.section} aria-labelledby="admin-login-title">
          <div className={loginStyles.centerWrap}>
            <div className={loginStyles.panel}>
              <header className={loginStyles.intro}>
                <span className={loginStyles.titleRule} aria-hidden="true" />
                <h1 id="admin-login-title" className={loginStyles.title}>
                  ACCESO ADMINISTRATIVO
                </h1>
                <p className={loginStyles.description}>
                  Ingresá tus credenciales para acceder al panel de administración.
                </p>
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

                <div className={`${formStyles.field} ${formStyles.fullWidth}`}>
                  <label className={formStyles.label} htmlFor={emailId}>
                    Correo electrónico
                    <span className={formStyles.required} aria-hidden="true">
                      {" "}
                      *
                    </span>
                  </label>
                  <input
                    id={emailId}
                    name="email"
                    className={formStyles.control}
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

                <div className={`${formStyles.field} ${formStyles.fullWidth}`}>
                  <label className={formStyles.label} htmlFor={passwordId}>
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
                      className={`${formStyles.control} ${loginStyles.passwordControl}`}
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
                      {showPassword ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                </div>

                <div className={`${loginStyles.actions} ${formStyles.fullWidth}`}>
                  <button
                    type="submit"
                    className={formStyles.submit}
                    aria-disabled={loading ? true : undefined}
                  >
                    {loading ? "INICIANDO SESIÓN…" : "INICIAR SESIÓN"}
                  </button>
                  <Link href="/" className={loginStyles.backButton}>
                    VOLVER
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
      <SiteFooter />
    </div>
  );
}