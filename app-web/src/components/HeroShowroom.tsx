"use client";

import { useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { FORM_SECTION_ID, MODELS_SECTION_ID, withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import {
  HERO_CINEMATIC_BACKDROP_TITLE,
  HERO_CINEMATIC_CAPTIONS,
  HERO_CINEMATIC_HOTSPOTS,
  HERO_CINEMATIC_IMAGE,
  HERO_CINEMATIC_KEYFRAMES,
  HERO_CINEMATIC_REL,
  HERO_CINEMATIC_SCROLL_VH,
  HERO_CINEMATIC_STAGE_LABELS,
} from "@/content/heroCinematic";
import type { CatalogModel } from "@/lib/catalog";
import styles from "./HeroShowroom.module.css";

const SMOOTH_INNER = { start: 0.22, end: 0.78 } as const;
const STAGE_COUNT = HERO_CINEMATIC_KEYFRAMES.length;
const FINAL_STAGE = STAGE_COUNT - 1;
const CLASS_CAPTION_ON = styles.captionOn;
const CLASS_PROGRESS_ON = styles.progressBarOn;
const CLASS_HOTSPOT_ON = styles.hotspotOn;
const CLASS_TAGLINE_ON = styles.taglineOn;

type HeroShowroomProps = {
  models: CatalogModel[];
  selectedModelId: string;
  /** Lleva al formulario sin cambiar el modelo elegido. */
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

export function HeroShowroom({ models, selectedModelId, onConsult }: HeroShowroomProps) {
  const content = campaign.hero;
  const reducedMotion = useReducedMotion() ?? false;

  const trackRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLParagraphElement>(null);
  const stageLabelRef = useRef<HTMLParagraphElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);

  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hotspotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hotspotLineRefs = useRef<(HTMLElement | null)[]>([]);
  const hotspotLabelRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const selectedModel = models.find((model) => model.id === selectedModelId);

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

    const baseWidth = Math.min(viewportWidth * 0.94, viewportHeight * 0.8 * HERO_CINEMATIC_IMAGE.aspectRatio);
    const cap = Math.max(
      1.6,
      (1.3 * (image.naturalWidth || 1024)) /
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
      const onStage =
        spot.stage === activeStage || (activeStage === FINAL_STAGE && spot.stage === 9);
      toggleClass(node, CLASS_HOTSPOT_ON, onStage);

      const inFinal = activeStage === FINAL_STAGE && spot.final;
      const narrow = viewportWidth < 760 && spot.finalNarrow;
      const angles = inFinal
        ? narrow
          ? spot.finalNarrow
          : spot.final
        : ([spot.lineDeg, spot.labelOffsetX, spot.labelOffsetY] as const);
      line.style.setProperty("--hotspot-rotate", `${angles?.[0] ?? spot.lineDeg}deg`);
      label.style.left = `${angles?.[1] ?? spot.labelOffsetX}px`;
      label.style.top = `${angles?.[2] ?? spot.labelOffsetY}px`;

      const rel = HERO_CINEMATIC_REL[spot.id];
      node.style.transform = `translate(${translateX + rel[0] * width * scale}px, ${translateY + rel[1] * height * scale}px)`;

      if (onStage) {
        label.style.transform = "";
        const box = label.getBoundingClientRect();
        const overflowLeft = box.left < 8 ? 8 - box.left : 0;
        const overflowRight = box.right > viewportWidth - 8 ? viewportWidth - 8 - box.right : 0;
        const shift = overflowLeft || overflowRight;
        if (shift) {
          label.style.transform = `translateX(${shift}px)`;
        }
      }
    });

    const scanPhase = smoothstep(0.83, 0.98, progress);
    const scan = scanRef.current;
    if (scan) {
      const scanVisible = scanPhase > 0 && scanPhase < 1;
      scan.style.opacity = scanVisible ? "1" : "0";
      scan.style.left = `${viewportWidth / 2 - width / 2 + scanPhase * width}px`;
    }

    toggleClass(taglineRef.current, CLASS_TAGLINE_ON, activeStage === FINAL_STAGE);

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

  function handleConsult(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onConsult();
  }

  const trackStyle = reducedMotion
    ? undefined
    : ({ height: `${HERO_CINEMATIC_SCROLL_VH}vh` } satisfies CSSProperties);

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div ref={trackRef} className={styles.track} style={trackStyle}>
        <div className={styles.stage}>
          <div className={styles.grid} aria-hidden="true" />

          <p ref={backdropRef} className={styles.backdropTitle} aria-hidden="true">
            {HERO_CINEMATIC_BACKDROP_TITLE}
          </p>

          <p ref={stageLabelRef} className={styles.stageLabel} aria-hidden="true" />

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
                style={{ transform: `rotate(var(--hotspot-rotate, ${spot.lineDeg}deg))` }}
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
              key={caption.title}
              ref={(node) => {
                captionRefs.current[index] = node;
              }}
              className={`${styles.caption} ${index === 0 ? styles.captionOn : ""}`}
            >
              <p className={styles.captionEyebrow}>{caption.eyebrow}</p>
              {index === 0 ? (
                <h1 id="hero-title" className={styles.captionTitle}>
                  {caption.title}
                </h1>
              ) : (
                <h2 className={styles.captionTitle}>{caption.title}</h2>
              )}
              <p className={styles.captionBody}>{caption.description}</p>
              {caption.hasActions ? (
                <div className={styles.actions}>
                  <a
                    className={`btnPrimary ${styles.cta}`}
                    href={`#${FORM_SECTION_ID}`}
                    onClick={handleConsult}
                  >
                    {content.cta}
                    {selectedModel ? (
                      <span className="visually-hidden">{content.ctaContext(selectedModel.name)}</span>
                    ) : null}
                    <span aria-hidden="true" className={styles.arrow}>
                      →
                    </span>
                  </a>
                  <a className={styles.secondary} href={`#${MODELS_SECTION_ID}`}>
                    {content.secondary}
                    <span aria-hidden="true" className={styles.arrow}>
                      ↓
                    </span>
                  </a>
                </div>
              ) : null}
            </div>
          ))}

          <div className={styles.progress} role="presentation" aria-hidden="true">
            {HERO_CINEMATIC_CAPTIONS.map((caption, index) => (
              <span
                key={`progress-${caption.title}`}
                ref={(node) => {
                  progressRefs.current[index] = node;
                }}
                className={`${styles.progressBar} ${index === 0 ? styles.progressBarOn : ""}`}
              />
            ))}
          </div>

          <p ref={taglineRef} className={styles.tagline}>
            For the ride
            <strong>FOR THE RIDE.</strong>
          </p>
        </div>
      </div>
    </section>
  );
}