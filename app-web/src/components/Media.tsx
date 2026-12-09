import Image from "next/image";
import { withBasePath } from "@/config/site";
import type { ApprovedImage } from "@/lib/catalog";
import styles from "./Media.module.css";

type MediaProps = {
  image: ApprovedImage | null;
  pendingLabel: string;
  tone: "dark" | "light";
  ratio: "wide" | "landscape";
  sizes: string;
  priority?: boolean;
};

/** Fotografía aprobada o, si falta, un espacio reservado identificado como pendiente. */
export function Media({ image, pendingLabel, tone, ratio, sizes, priority }: MediaProps) {
  const frameClass = `${styles.frame} ${styles[ratio]} ${styles[tone]}`;

  if (image) {
    return (
      <div className={frameClass}>
        <Image
          className={styles.image}
          src={withBasePath(image.src)}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes={sizes}
          priority={priority}
        />
      </div>
    );
  }

  return (
    <div className={`${frameClass} ${styles.pending}`}>
      <span className={styles.pendingLabel}>{pendingLabel}</span>
    </div>
  );
}
