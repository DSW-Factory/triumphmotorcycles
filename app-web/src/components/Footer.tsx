import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.brand}>TRIUMPH ARGENTINA — PROPUESTA DE LANDING</p>
        <p className={styles.note}>
          Textos legales y aviso de privacidad pendientes de aprobación.
          Fotografías oficiales pendientes. No es una publicación autorizada.
        </p>
      </div>
    </footer>
  );
}
