import Image from "next/image";
import { formSplitVisual, formSplitImageSrc } from "@/config/formSplitVisual";
import styles from "./LeadForm.module.css";

type FormSplitVisualProps = {
  modelName?: string;
};

/** Columna izquierda del formulario en pantalla dividida (prioridad de carga en landing). */
export function FormSplitVisual({ modelName = "" }: FormSplitVisualProps) {
  const { image } = formSplitVisual;
  const kicker = modelName ? "Modelo elegido" : "Triumph Argentina";

  return (
    <aside className={styles.visualPanel} aria-label="Imagen del modelo elegido">
      <Image
        className={styles.visualImage}
        src={formSplitImageSrc()}
        alt={image.alt}
        fill
        sizes="(min-width: 861px) 42vw, 100vw"
        priority
        quality={92}
      />
      <div className={styles.visualCaption}>
        <p className={styles.visualKicker}>{kicker}</p>
        <p className={styles.visualModel} aria-live="polite">
          {modelName}
        </p>
      </div>
    </aside>
  );
}