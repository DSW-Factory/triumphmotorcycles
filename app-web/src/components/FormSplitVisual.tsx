"use client";

import { useEffect, useRef } from "react";
import type { FormSplitVisualConfig } from "@/lib/form/split-visual";
import { resolveFormMediaUrl } from "@/lib/form/split-visual";
import styles from "./LeadForm.module.css";

type FormSplitVisualProps = {
  modelName?: string;
  config: FormSplitVisualConfig | null | undefined;
};

/** Columna izquierda del formulario: video o imagen según la publicación activa. */
export function FormSplitVisual({ modelName = "", config }: FormSplitVisualProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const kicker = modelName ? "Modelo elegido" : "Triumph Argentina";

  const mode = config?.enabled ? config.mode : "none";
  const videoSrc = config?.video?.src ? resolveFormMediaUrl(config.video.src) : "";
  const posterSrc = config?.poster?.src ? resolveFormMediaUrl(config.poster.src) : undefined;
  const imageSrc = config?.image?.src ? resolveFormMediaUrl(config.image.src) : "";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== "video" || !videoSrc) return;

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
  }, [mode, videoSrc]);

  return (
    <aside className={styles.visualPanel} aria-label="Contenido visual del formulario">
      {mode === "image" && imageSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={imageSrc}
          className={styles.visualMedia}
          src={imageSrc}
          alt={config?.image?.alt ?? "Imagen del formulario"}
          width={config?.image?.width ?? 800}
          height={config?.image?.height ?? 1120}
        />
      ) : mode === "video" && videoSrc ? (
        <video
          key={`${videoSrc}|${posterSrc ?? ""}`}
          ref={videoRef}
          className={styles.visualMedia}
          src={videoSrc}
          poster={posterSrc}
          width={config?.video?.width ?? 800}
          height={config?.video?.height ?? 1120}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      ) : null}
      <div className={styles.visualCaption}>
        <p className={styles.visualKicker}>{kicker}</p>
        <p className={styles.visualModel} aria-live="polite">
          {modelName}
        </p>
      </div>
    </aside>
  );
}