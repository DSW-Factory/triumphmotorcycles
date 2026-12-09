import Link from "next/link";
import { FORM_SECTION_ID, MODELS_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { BrandMark } from "./BrandMark";
import styles from "./SiteHeader.module.css";

type SiteHeaderProps = {
  /** `true` cuando el formulario está en la misma página. */
  formOnPage: boolean;
};

export function SiteHeader({ formOnPage }: SiteHeaderProps) {
  const modelsHref = formOnPage ? `#${MODELS_SECTION_ID}` : `/#${MODELS_SECTION_ID}`;
  const consultHref = formOnPage ? `#${FORM_SECTION_ID}` : `/#${FORM_SECTION_ID}`;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <BrandMark />
        <nav className={styles.nav} aria-label="Secciones de la landing">
          {formOnPage ? (
            <a className={styles.navLink} href={modelsHref}>
              {campaign.header.navModels}
            </a>
          ) : (
            <Link className={styles.navLink} href={modelsHref}>
              {campaign.header.navModels}
            </Link>
          )}
          {formOnPage ? (
            <a className={styles.navPrimary} href={consultHref}>
              {campaign.header.navConsult}
            </a>
          ) : (
            <Link className={styles.navPrimary} href={consultHref}>
              {campaign.header.navConsult}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}