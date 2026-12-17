import { BrandMark } from "./BrandMark";
import styles from "./SiteHeader.module.css";

type SiteHeaderProps = {
  /** Fondo transparente para ver imagen de fondo (p. ej. login admin). */
  overlay?: boolean;
};

export function SiteHeader({ overlay = false }: SiteHeaderProps) {
  return (
    <header className={`${styles.header} ${overlay ? styles.headerOverlay : ""}`}>
      <div className={styles.inner}>
        <BrandMark />
      </div>
    </header>
  );
}