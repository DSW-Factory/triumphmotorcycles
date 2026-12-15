import { campaign } from "@/content/campaign";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  const { legalHeading, legalPending, copyright } = campaign.footer;
  const year = new Date().getFullYear();
  const privacyLinks = campaign.form.privacy.links;

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.legal}>
          <h2 className={styles.heading}>{legalHeading}</h2>
          {privacyLinks.length > 0 ? (
            <ul className={styles.linkList}>
              {privacyLinks.map((link) => (
                <li key={link.href}>
                  <a className={styles.link} href={link.href}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.pending}>{legalPending}</p>
          )}
        </div>
        <p className={styles.copy}>{copyright(year)}</p>
      </div>
    </footer>
  );
}