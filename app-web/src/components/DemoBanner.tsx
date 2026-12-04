import styles from "./DemoBanner.module.css";

export function DemoBanner() {
  return (
    <div className={styles.banner} role="status">
      MODO DEMO — No envía ni guarda datos reales. Usá datos ficticios. El
      almacenamiento productivo aún no está conectado.
    </div>
  );
}
