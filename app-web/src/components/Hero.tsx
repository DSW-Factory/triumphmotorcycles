import { FORM_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import { Media } from "./Media";
import styles from "./Hero.module.css";

export function Hero() {
  const { eyebrow, title, description, cta, image, imagePendingLabel } = campaign.hero;

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1 id="hero-title" className={styles.title}>
            {title}
          </h1>
          <p className={styles.description}>{description}</p>
          <a className={styles.cta} href={`#${FORM_SECTION_ID}`}>
            {cta}
          </a>
        </div>
        <div className={styles.media}>
          <Media
            image={image}
            pendingLabel={imagePendingLabel}
            tone="dark"
            ratio="wide"
            sizes="(min-width: 960px) 50vw, 100vw"
            priority
          />
        </div>
      </div>
    </section>
  );
}
