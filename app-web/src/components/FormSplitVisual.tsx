"use client";

import { useEffect, useRef } from "react";
import {
  formSplitPosterSrc,
  formSplitVideoSrc,
  formSplitVisual,
} from "@/config/formSplitVisual";
import styles from "./LeadForm.module.css";

type FormSplitVisualProps = {
  modelName?: string;
};

/** Columna izquierda del formulario: video en loop a tamaño del panel. */
export function FormSplitVisual({ modelName = "" }: FormSplitVisualProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const kicker = modelName ? "Modelo elegido" : "Triumph Argentina";
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPlayback = () => {
      if (motion.matches) {
        video.pause();
        return;
      }
      void video.play().catch(() => {
        /* autoplay puede bloquearse; el póster cubre el primer frame */
      });
    };

    syncPlayback();
    motion.addEventListener("change", syncPlayback);
    return () => motion.removeEventListener("change", syncPlayback);
  }, []);

  return (
    <aside className={styles.visualPanel} aria-label="Video del modelo elegido">
      <video
        ref={videoRef}
        className={styles.visualMedia}
        src={formSplitVideoSrc()}
        poster={formSplitPosterSrc()}
        width={formSplitVisual.video.width}
        height={formSplitVisual.video.height}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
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