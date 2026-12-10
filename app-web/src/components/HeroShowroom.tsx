"use client";

import Image from "next/image";
import { useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { FORM_SECTION_ID, MODELS_SECTION_ID, withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import { heroSlides } from "@/content/heroSlides";
import type { CatalogModel } from "@/lib/catalog";
import styles from "./HeroShowroom.module.css";

const SLIDE_COUNT = heroSlides.length;
const AUTO_MS = 6000;
const FADE_MS = 800;

type HeroShowroomProps = {
  models: CatalogModel[];
  selectedModelId: string;
  /** Lleva al formulario sin cambiar el modelo elegido (no vinculado al slide). */
  onConsult: () => void;
};

export function HeroShowroom({ models, selectedModelId, onConsult }: HeroShowroomProps) {
  const content = campaign.hero;
  const controls = content.slideshow;
  const reducedMotion = useReducedMotion() ?? false;
  const fadeMs = reducedMotion ? 0 : FADE_MS;

  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [inView, setInView] = useState(true);
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [failed, setFailed] = useState<ReadonlySet<number>>(() => new Set());

  const heroRef = useRef<HTMLElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controlsId = useId();

  const selectedModel = models.find((model) => model.id === selectedModelId);

  const markLoaded = useCallback((slideIndex: number) => {
    setLoaded((previous) => (previous.has(slideIndex) ? previous : new Set(previous).add(slideIndex)));
  }, []);

  const markFailed = useCallback((slideIndex: number) => {
    setFailed((previous) => (previous.has(slideIndex) ? previous : new Set(previous).add(slideIndex)));
  }, []);

  const nextPlayable = useCallback(
    (from: number, step: 1 | -1): number | null => {
      for (let offset = 1; offset <= SLIDE_COUNT; offset += 1) {
        const candidate = (from + step * offset + SLIDE_COUNT * 8) % SLIDE_COUNT;
        if (!failed.has(candidate)) {
          return candidate;
        }
      }
      return null;
    },
    [failed],
  );

  const goTo = useCallback(
    (target: number) => {
      if (target < 0 || target >= SLIDE_COUNT || failed.has(target)) {
        return;
      }
      if (!loaded.has(target)) {
        return;
      }
      setIndex(target);
    },
    [failed, loaded],
  );

  const goNext = useCallback(() => {
    const target = nextPlayable(index, 1);
    if (target !== null && target !== index) {
      setIndex(target);
    }
  }, [index, nextPlayable]);

  const goPrevious = useCallback(() => {
    const target = nextPlayable(index, -1);
    if (target !== null) {
      setIndex(target);
    }
  }, [index, nextPlayable]);

  useEffect(() => {
    heroSlides.forEach((slide, slideIndex) => {
      if (slideIndex === 0) {
        return;
      }
      const img = new window.Image();
      img.src = withBasePath(slide.src);
      const done = () => markLoaded(slideIndex);
      img.addEventListener("load", done);
      img.addEventListener("error", () => markFailed(slideIndex));
    });
  }, [markFailed, markLoaded]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.15 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const autoEnabled = !userPaused && !reducedMotion && pageVisible && inView;

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!autoEnabled) {
      return;
    }
    const target = nextPlayable(index, 1);
    if (target === null || target === index) {
      return;
    }
    if (!loaded.has(target)) {
      return;
    }
    timerRef.current = setTimeout(goNext, AUTO_MS);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoEnabled, goNext, index, loaded, nextPlayable]);

  function pauseFromUser() {
    setUserPaused(true);
  }

  function handleConsult(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onConsult();
  }

  function handleControlKeyDown(event: KeyboardEvent) {
    if (event.key === " " || event.key === "Enter" || event.key.startsWith("Arrow")) {
      pauseFromUser();
    }
  }

  return (
    <section ref={heroRef} className={styles.hero} aria-labelledby="hero-title">
      <div
        className={styles.slides}
        aria-hidden="true"
        style={{ ["--hero-fade-ms" as string]: `${fadeMs}ms` }}
      >
        {heroSlides.map((slide, slideIndex) => {
          const active = slideIndex === index;
          const failedSlide = failed.has(slideIndex);
          if (failedSlide) {
            return null;
          }
          return (
            <div
              key={slide.src}
              className={active ? styles.slideActive : styles.slide}
              data-slide={slideIndex}
              style={
                {
                  ["--hero-object-position" as string]: slide.objectPosition,
                  ["--hero-object-position-narrow" as string]: slide.objectPositionNarrow,
                } satisfies CSSProperties
              }
            >
              <Image
                className={styles.slideImage}
                src={withBasePath(slide.src)}
                alt=""
                fill
                sizes="100vw"
                priority={slideIndex === 0}
                loading={slideIndex === 0 ? "eager" : "lazy"}
                onLoad={() => markLoaded(slideIndex)}
                onError={() => markFailed(slideIndex)}
              />
            </div>
          );
        })}
      </div>

      <div className={styles.scrim} aria-hidden="true" />

      <div className={styles.stack}>
        <div className={styles.content}>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h1 id="hero-title" className={styles.title}>
            {content.title}
          </h1>
          <p className={styles.description}>{content.description}</p>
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
        </div>

        <div
          id={controlsId}
          className={styles.controls}
          role="group"
          aria-label="Controles de la presentación fotográfica"
          onKeyDown={handleControlKeyDown}
        >
          <button type="button" className={styles.control} onClick={() => { pauseFromUser(); goPrevious(); }}>
            <span aria-hidden="true">←</span>
            <span className="visually-hidden">{controls.previous}</span>
          </button>
          <div className={styles.indicators} role="presentation">
            {heroSlides.map((slide, slideIndex) => {
              if (failed.has(slideIndex)) {
                return null;
              }
              const active = slideIndex === index;
              return (
                <button
                  key={slide.src}
                  type="button"
                  className={active ? styles.indicatorActive : styles.indicator}
                  aria-current={active ? "true" : undefined}
                  aria-label={controls.goto(slideIndex + 1)}
                  onClick={() => {
                    pauseFromUser();
                    goTo(slideIndex);
                  }}
                />
              );
            })}
          </div>
          <button type="button" className={styles.control} onClick={() => { pauseFromUser(); goNext(); }}>
            <span aria-hidden="true">→</span>
            <span className="visually-hidden">{controls.next}</span>
          </button>
          <button
            type="button"
            className={styles.controlPause}
            aria-pressed={userPaused}
            onClick={() => setUserPaused((paused) => !paused)}
          >
            {userPaused ? controls.resume : controls.pause}
          </button>
        </div>
      </div>
    </section>
  );
}