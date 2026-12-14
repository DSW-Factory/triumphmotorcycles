"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { withBasePath } from "@/config/site";
import {
  HERO_CINEMATIC_BACKDROP_TITLE,
  HERO_CINEMATIC_CAPTIONS,
  HERO_CINEMATIC_CHROME,
  HERO_CINEMATIC_HOTSPOTS,
  HERO_CINEMATIC_IMAGE,
  HERO_CINEMATIC_KEYFRAMES,
  HERO_CINEMATIC_LINKS,
  HERO_CINEMATIC_REL,
  HERO_CINEMATIC_SCROLL_VH,
  HERO_CINEMATIC_STAGE_LABELS,
  HERO_CINEMATIC_STATS,
} from "@/content/heroCinematic";
import type { CatalogModel } from "@/lib/catalog";
import styles from "./HeroShowroom.module.css";

const SMOOTH_INNER = { start: 0.22, end: 0.78 } as const;
const STAGE_COUNT = HERO_CINEMATIC_KEYFRAMES.length;
const FINAL_STAGE = STAGE_COUNT - 1;
const CLASS_CAPTION_ON = styles.captionOn;
const CLASS_PROGRESS_ON = styles.progressBarOn;
const CLASS_HOTSPOT_ON = styles.hotspotOn;
const CLASS_STATS_ON = styles.statsOn;

type HeroShowroomProps = {
  models: CatalogModel[];
  selectedModelId: string;
  onConsult: () => void;
};

function smoothstep(edge0: number, edge1: number, value: number): number {
  const x = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return x * x * (3 - 2 * x);
}

function scrollProgress(track: HTMLElement, viewportHeight: number): number {
  const rect = track.getBoundingClientRect();
  const span = track.offsetHeight - viewportHeight;
  if (span <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, -rect.top / span));
}

function toggleClass(element: Element | null | undefined, className: string | undefined, on: boolean) {
  if (element && className) {
    element.classList.toggle(className, on);
  }
}

export function HeroShowroom(props: HeroShowroomProps) {
  void props;
  const reducedMotion = useReducedMotion() ?? false;

  const trackRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLParagraphElement>(null);
  const stageLabelRef = useRef<HTMLParagraphElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const statValueRefs = useRef<(HTMLElement | null)[]>([]);

  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hotspotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hotspotLineRefs = useRef<(HTMLElement | null)[]>([]);
  const hotspotLabelRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const frame = useCallback(() => {
    const track = trackRef.current;
    const zoom = zoomRef.current;
    const image = imageRef.current;
    if (!track || !zoom || !image) {
      return;
    }

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const progress = reducedMotion ? 0 : scrollProgress(track, viewportHeight);

    const stageSpan = STAGE_COUNT - 1;
    const stageFloat = Math.min(progress * stageSpan, stageSpan - 0.0001);
    const stageIndex = Math.floor(stageFloat);
    const localT = smoothstep(SMOOTH_INNER.start, SMOOTH_INNER.end, stageFloat - stageIndex);
    const from = HERO_CINEMATIC_KEYFRAMES[stageIndex] ?? HERO_CINEMATIC_KEYFRAMES[0];
    const to = HERO_CINEMATIC_KEYFRAMES[stageIndex + 1] ?? HERO_CINEMATIC_KEYFRAMES[FINAL_STAGE];
    if (!from || !to) {
      return;
    }

    const baseWidth = Math.min(
      viewportWidth * 0.94,
      viewportHeight * 0.8 * HERO_CINEMATIC_IMAGE.aspectRatio,
    );
    const cap = Math.max(
      1.6,
      (1.3 * (image.naturalWidth || HERO_CINEMATIC_IMAGE.naturalWidth)) /
        (baseWidth * Math.min(window.devicePixelRatio || 1, 2)),
    );
    const scale = Math.min(from.scale + (to.scale - from.scale) * localT, cap);
    const focalX = from.focal[0] + (to.focal[0] - from.focal[0]) * localT;
    const focalY = from.focal[1] + (to.focal[1] - from.focal[1]) * localT;

    let height = viewportHeight * 0.8;
    let width = height * HERO_CINEMATIC_IMAGE.aspectRatio;
    if (width > viewportWidth * 0.94) {
      width = viewportWidth * 0.94;
      height = width / HERO_CINEMATIC_IMAGE.aspectRatio;
    }

    const zoomFactor = Math.min(1, (scale - 1) / 1.6);
    const centerX = viewportWidth * (viewportWidth > 760 ? 0.56 + 0.04 * zoomFactor : 0.5);
    const centerY = viewportHeight * (0.55 - 0.04 * zoomFactor);
    const translateX = centerX - focalX * width * scale;
    const translateY = centerY - focalY * height * scale;

    zoom.style.width = `${width * scale}px`;
    zoom.style.height = `${height * scale}px`;
    zoom.style.transform = `translate(${translateX}px, ${translateY}px)`;

    const activeStage = Math.round(stageFloat);
    captionRefs.current.forEach((node, index) => {
      toggleClass(node, CLASS_CAPTION_ON, index === activeStage);
    });
    progressRefs.current.forEach((node, index) => {
      toggleClass(node, CLASS_PROGRESS_ON, index === activeStage);
    });

    HERO_CINEMATIC_HOTSPOTS.forEach((spot, index) => {
      const node = hotspotRefs.current[index];
      const line = hotspotLineRefs.current[index];
      const label = hotspotLabelRefs.current[index];
      if (!node || !line || !label) {
        return;
      }
      const on = spot.stage === activeStage || activeStage === FINAL_STAGE;
      toggleClass(node, CLASS_HOTSPOT_ON, on);

      const inFinal = activeStage === FINAL_STAGE && spot.final;
      const narrow = viewportWidth < 760 && spot.finalNarrow;
      const layout = inFinal
        ? narrow
          ? spot.finalNarrow
          : spot.final
        : ([spot.lineDeg, spot.labelOffsetX, spot.labelOffsetY] as const);

      line.style.setProperty("--hotspot-rotate", `${layout[0]}deg`);
      label.style.left = `${layout[1]}px`;
      label.style.top = `${layout[2]}px`;

      const rel = HERO_CINEMATIC_REL[spot.id];
      node.style.transform = `translate(${translateX + rel[0] * width * scale}px, ${translateY + rel[1] * height * scale}px)`;

      if (on) {
        label.style.transform = "";
        const box = label.getBoundingClientRect();
        const shiftLeft = box.left < 8 ? 8 - box.left : 0;
        const shiftRight = box.right > viewportWidth - 8 ? viewportWidth - 8 - box.right : 0;
        const shift = shiftLeft || shiftRight;
        if (shift) {
          label.style.transform = `translateX(${shift}px)`;
        }
      }
    });

    const scanPhase = smoothstep(0.83, 0.98, progress);
    const scan = scanRef.current;
    if (scan) {
      scan.style.opacity = scanPhase > 0 && scanPhase < 1 ? "1" : "0";
      scan.style.left = `${viewportWidth / 2 - width / 2 + scanPhase * width}px`;
    }

    toggleClass(statsRef.current, CLASS_STATS_ON, activeStage === FINAL_STAGE);

    const statPhase = smoothstep(0.86, 0.99, progress);
    const [n1, n2, n3] = statValueRefs.current;
    if (n1) {
      n1.textContent = String(Math.round(HERO_CINEMATIC_STATS.displacement * statPhase));
    }
    if (n2) {
      n2.textContent = String(Math.round(HERO_CINEMATIC_STATS.cylinders * statPhase));
    }
    if (n3) {
      n3.textContent = String(Math.round(HERO_CINEMATIC_STATS.technologies * statPhase));
    }

    backdropRef.current?.style.setProperty("transform", `translate(${-progress * 70}vw, -50%)`);
    if (stageLabelRef.current) {
      stageLabelRef.current.textContent = HERO_CINEMATIC_STAGE_LABELS[activeStage] ?? "";
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      frame();
      return;
    }
    let raf = 0;
    const loop = () => {
      frame();
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [frame, reducedMotion]);

  useEffect(() => {
    const onResize = () => frame();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [frame]);

  const trackStyle = reducedMotion
    ? undefined
    : ({ height: `${HERO_CINEMATIC_SCROLL_VH}vh` } satisfies CSSProperties);

  function renderActions() {
    return (
      <div className={styles.actions}>
        <a
          className={styles.btn}
          href={HERO_CINEMATIC_LINKS.discover}
          target="_blank"
          rel="noopener noreferrer"
        >
          Descubrir más
        </a>
        <a
          className={`${styles.btn} ${styles.btnOutline}`}
          href={HERO_CINEMATIC_LINKS.configure}
          target="_blank"
          rel="noopener noreferrer"
        >
          Configurar
        </a>
      </div>
    );
  }

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div ref={trackRef} className={styles.track} style={trackStyle}>
        <div className={styles.stage}>
          <div className={styles.chromeNav} aria-hidden="true">
            <span className={styles.chromeBrand}>{HERO_CINEMATIC_CHROME.brand}</span>
            <span className={styles.chromeModel}>{HERO_CINEMATIC_CHROME.model}</span>
          </div>

          <div className={styles.grid} aria-hidden="true" />

          <p ref={backdropRef} className={styles.backdropTitle} aria-hidden="true">
            {HERO_CINEMATIC_BACKDROP_TITLE}
          </p>

          <p ref={stageLabelRef} className={styles.stageLabel} aria-hidden="true">
            {HERO_CINEMATIC_STAGE_LABELS[0]}
          </p>

          <div ref={zoomRef} className={styles.zoom}>
            <div className={styles.shadow} aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imageRef}
              className={styles.bikeImage}
              src={withBasePath(HERO_CINEMATIC_IMAGE.src)}
              alt={HERO_CINEMATIC_IMAGE.alt}
              decoding="async"
              onLoad={() => frame()}
            />
          </div>

          <div ref={scanRef} className={styles.scan} aria-hidden="true" />

          {HERO_CINEMATIC_HOTSPOTS.map((spot, index) => (
            <div
              key={spot.id}
              ref={(node) => {
                hotspotRefs.current[index] = node;
              }}
              className={styles.hotspot}
            >
              <span className={styles.hotspotPulse} aria-hidden="true" />
              <u
                ref={(node) => {
                  hotspotLineRefs.current[index] = node;
                }}
                className={styles.hotspotLine}
              />
              <span
                ref={(node) => {
                  hotspotLabelRefs.current[index] = node;
                }}
                className={styles.hotspotLabel}
              >
                {spot.label}
              </span>
            </div>
          ))}

          {HERO_CINEMATIC_CAPTIONS.map((caption, index) => (
            <div
              key={`${caption.eyebrow}-${caption.title}`}
              ref={(node) => {
                captionRefs.current[index] = node;
              }}
              className={`${styles.caption} ${index === 0 ? styles.captionOn : ""}`}
            >
              <small className={styles.captionEyebrow}>{caption.eyebrow}</small>
              {index === 0 ? (
                <h1 id="hero-title" className={styles.captionTitle}>
                  {caption.title}
                </h1>
              ) : (
                <h2 className={styles.captionTitle}>{caption.title}</h2>
              )}
              <p className={styles.captionBody}>{caption.description}</p>
              {caption.actions ? renderActions() : null}
            </div>
          ))}

          <div className={styles.progress} role="presentation" aria-hidden="true">
            {HERO_CINEMATIC_CAPTIONS.map((caption, index) => (
              <span
                key={`progress-${caption.eyebrow}`}
                ref={(node) => {
                  progressRefs.current[index] = node;
                }}
                className={`${styles.progressBar} ${index === 0 ? styles.progressBarOn : ""}`}
              />
            ))}
          </div>

          <div ref={statsRef} className={styles.stats} aria-hidden="true">
            <p className={styles.statItem}>
              <span ref={(node) => { statValueRefs.current[0] = node; }} className={styles.statValue}>
                0
              </span>
              cc
            </p>
            <p className={styles.statItem}>
              <span ref={(node) => { statValueRefs.current[1] = node; }} className={styles.statValue}>
                0
              </span>
              cilindros
            </p>
            <p className={styles.statItem}>
              <span ref={(node) => { statValueRefs.current[2] = node; }} className={styles.statValue}>
                0
              </span>
              tecnologías
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}