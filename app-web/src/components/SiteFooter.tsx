import Link from "next/link";
import { campaign } from "@/content/campaign";
import { SocialIcon } from "@/components/SocialIcon";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  const { navLinks, social, copyright } = campaign.footer;
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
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
        <Link
          href="/admin/login"
          className={styles.adminDot}
          aria-label="Ingreso administrativo"
        />
      </div>
    </footer>
  );
}