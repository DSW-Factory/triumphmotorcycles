import Image from "next/image";
import { withBasePath } from "@/config/site";
import type { ApprovedImage } from "@/lib/catalog";
import styles from "./HeroVisual.module.css";

type HeroVisualProps = {
  image: ApprovedImage | null;
  pendingLabel: string;
};

/** Imagen de campaña o espacio reservado compacto (no ocupa media pantalla en móvil). */
export function HeroVisual({ image, pendingLabel }: HeroVisualProps) {
  if (image) {
    return (
      <div className={styles.frame} data-has-image>
        <Image
          className={styles.image}
          src={withBasePath(image.src)}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(min-width: 960px) 44vw, 100vw"
          priority
        />
      </div>
    );
  }

  return (
    <div className={styles.frame} role="img" aria-label={pendingLabel}>
      <span className={styles.accent} aria-hidden="true" />
      <p className={styles.pendingLabel}>{pendingLabel}</p>
    </div>
  );
}