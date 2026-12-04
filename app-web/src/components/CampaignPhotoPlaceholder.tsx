import styles from "./CampaignPhotoPlaceholder.module.css";

export function CampaignPhotoPlaceholder() {
  return (
    <div className={styles.frame} role="img" aria-label="Espacio reservado para fotografía oficial de campaña">
      <p className={styles.title}>FOTOGRAFÍA OFICIAL DE CAMPAÑA</p>
      <p className={styles.body}>
        Espacio reservado. La versión final usará una imagen a color aprobada por
        Triumph, con recorte propio para escritorio y móvil. No se inventan
        fotografías en esta etapa.
      </p>
    </div>
  );
}
