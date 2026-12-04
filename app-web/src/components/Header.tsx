import { TriumphWordmark } from "@/components/TriumphWordmark";
import { ROUTES } from "@/lib/paths";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <TriumphWordmark href={ROUTES.home} />
        <a className={styles.consult} href={ROUTES.formAnchor}>
          CONSULTAR
        </a>
      </div>
    </header>
  );
}
