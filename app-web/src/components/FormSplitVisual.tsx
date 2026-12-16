import Image from "next/image";
import { formSplitVisual, formSplitImageSrc } from "@/config/formSplitVisual";
import styles from "./LeadForm.module.css";

/** Columna izquierda del formulario en pantalla dividida (prioridad de carga en landing). */
export function FormSplitVisual() {
  const { image } = formSplitVisual;
  return (
    <div className={styles.visualPanel} aria-hidden="true">
      <Image
        className={styles.visualImage}
        src={formSplitImageSrc()}
        alt={image.alt}
        fill
        sizes="(min-width: 961px) 50vw, 100vw"
        priority
        quality={92}
      />
    </div>
  );
}