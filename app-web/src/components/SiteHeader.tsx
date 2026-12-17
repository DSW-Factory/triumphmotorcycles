import { BrandMark } from "./BrandMark";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <BrandMark />
      </div>
    </header>
  );
}