import Link from "next/link";
import styles from "./TriumphWordmark.module.css";

type TriumphWordmarkProps = {
  href?: string;
};

/**
 * Wordmark tipográfico provisional (Arial).
 * Reemplazar por el logo negativo oficial de brand/ cuando esté disponible.
 * No inventa el badge triangular ni aplica efectos CSS al logo.
 */
export function TriumphWordmark({ href = "/" }: TriumphWordmarkProps) {
  return (
    <Link className={styles.wordmark} href={href} aria-label="Triumph Argentina">
      <span className={styles.text} aria-hidden="true">
        TRIUMPH
      </span>
    </Link>
  );
}
