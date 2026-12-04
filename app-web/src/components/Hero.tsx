import { CampaignPhotoPlaceholder } from "@/components/CampaignPhotoPlaceholder";
import { ROUTES } from "@/lib/paths";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>TRIUMPH ARGENTINA</p>
          <h1 id="hero-heading" className={styles.title}>
            TU PRÓXIMA TRIUMPH EMPIEZA ACÁ.
          </h1>
          <p className={styles.lead}>
            Elegí el modelo que te interesa y el concesionario donde querés
            recibir asesoramiento.
          </p>
          <a className={styles.cta} href={ROUTES.formAnchor}>
            QUIERO MÁS INFORMACIÓN →
          </a>
        </div>
        <div className={styles.media}>
          <CampaignPhotoPlaceholder />
        </div>
      </div>
    </section>
  );
}
