import { campaign } from "@/content/campaign";
import { BrandMark } from "./BrandMark";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  const { legalHeading, legalPending } = campaign.footer;

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <BrandMark />
        <div className={styles.legal}>
          <h2 className={styles.heading}>{legalHeading}</h2>
          <p className={styles.pending}>{legalPending}</p>
        </div>
      </div>
    </footer>
  );
}
