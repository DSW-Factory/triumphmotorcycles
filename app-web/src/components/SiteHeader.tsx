import Link from "next/link";
import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { BrandMark } from "./BrandMark";
import styles from "./SiteHeader.module.css";

type SiteHeaderProps = {
  /** `true` cuando el formulario está en la misma página. */
  formOnPage: boolean;
};

export function SiteHeader({ formOnPage }: SiteHeaderProps) {
  const label = campaign.header.cta;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <BrandMark />
        {formOnPage ? (
          <a className={styles.cta} href={`#${FORM_SECTION_ID}`}>
            {label}
          </a>
        ) : (
          <Link className={styles.cta} href={`/#${FORM_SECTION_ID}`}>
            {label}
          </Link>
        )}
      </div>
    </header>
  );
}
