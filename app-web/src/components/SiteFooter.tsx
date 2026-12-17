import Link from "next/link";
import { campaign } from "@/content/campaign";
import { SocialIcon } from "@/components/SocialIcon";
import styles from "./SiteFooter.module.css";

type SiteFooterProps = {
  /** Ocultar el acceso discreto (p. ej. en la propia pantalla de login). */
  showAdminDot?: boolean;
  /** Fondo transparente para ver imagen de fondo (p. ej. login admin). */
  overlay?: boolean;
};

export function SiteFooter({ showAdminDot = true, overlay = false }: SiteFooterProps) {
  const { navLinks, social, copyright } = campaign.footer;
  const year = new Date().getFullYear();

  return (
    <footer className={`${styles.footer} ${overlay ? styles.footerOverlay : ""}`}>
      <div className={styles.inner}>
        <ul className={styles.social} aria-label="Redes sociales">
          {social.map((item) => (
            <li key={item.href}>
              <a
                className={styles.socialLink}
                href={item.href}
                aria-label={item.label}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SocialIcon network={item.network} />
              </a>
            </li>
          ))}
        </ul>

        <hr className={styles.rule} />

        <div className={styles.bottom}>
          <nav aria-label="Enlaces del sitio">
            <ul className={styles.nav}>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a className={styles.navLink} href={link.href}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p className={styles.copy}>{copyright(year)}</p>
        </div>
        {showAdminDot ? (
          <Link
            href="/admin/login"
            className={styles.adminDot}
            aria-label="Ingreso administrativo"
          />
        ) : null}
      </div>
    </footer>
  );
}