"use client";

import Image, { getImageProps } from "next/image";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { FORM_SECTION_ID, MODELS_SECTION_ID, withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { ApprovedImage, CatalogModel } from "@/lib/catalog";
import { changeDirection, formatPosition, wrapIndex } from "@/lib/showroom";
import { useStageParallax } from "./useStageParallax";
import styles from "./HeroShowroom.module.css";

type HeroShowroomProps = {
  models: CatalogModel[];
  /** Selecciona el modelo en el formulario existente y lleva al visitante hasta él. */
  onConsult: (modelId: string) => void;
};

type Shown = { index: number; direction: 1 | -1 };

const STAGE_SIZES = "(min-width: 960px) 58vw, 100vw";
const EASE: Transition["ease"] = [0.22, 1, 0.36, 1];
/** Cambios más seguidos que esto se muestran sin transición para que gane la última elección. */
const BURST_MS = 260;

function stageImageProps(image: ApprovedImage) {
  return getImageProps({
    src: withBasePath(image.src),
    alt: image.alt,
    fill: true,
    sizes: STAGE_SIZES,
  }).props;
}

function decodeImage(image: ApprovedImage): Promise<void> {
  const props = stageImageProps(image);
  const element = new window.Image();
  if (props.sizes) element.sizes = props.sizes;
  if (props.srcSet) element.srcset = props.srcSet;
  element.src = props.src;
  return element.decode();
}

const pad = (index: number, total: number) =>
  String(index + 1).padStart(Math.max(2, String(total).length), "0");

export function HeroShowroom(props: HeroShowroomProps) {
  const [first] = props.models;
  return first ? <Showroom {...props} first={first} /> : null;
}

function Showroom({ models, first, onConsult }: HeroShowroomProps & { first: CatalogModel }) {
  const content = campaign.hero;
  const total = models.length;
  const reducedMotion = useReducedMotion() ?? false;

  const [requestedIndex, setRequestedIndex] = useState(0);
  const [shown, setShown] = useState<Shown>({ index: 0, direction: 1 });
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [presenceKey, setPresenceKey] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const decoded = useRef(new Set<string>());
  const inFlight = useRef(new Map<string, Promise<void>>());
  const latestRequest = useRef(0);
  const lastChangeAt = useRef(Number.NEGATIVE_INFINITY);
  const railMounted = useRef(false);

  const requested = models[requestedIndex] ?? first;
  const displayed = models[shown.index] ?? first;
  const loading = requested.id !== displayed.id;
  const showsPhoto = Boolean(displayed.image) && !failed.has(displayed.id);

  const parallax = useStageParallax(stageRef, reducedMotion, !showsPhoto);

  function markFailed(modelId: string) {
    setFailed((previous) => (previous.has(modelId) ? previous : new Set(previous).add(modelId)));
  }

  function prefetch(model: CatalogModel | undefined): Promise<void> | null {
    if (!model?.image || decoded.current.has(model.id)) {
      return null;
    }
    const existing = inFlight.current.get(model.id);
    if (existing) {
      return existing;
    }
    const task = decodeImage(model.image).then(
      () => {
        decoded.current.add(model.id);
      },
      (error: unknown) => {
        inFlight.current.delete(model.id);
        throw error;
      },
    );
    inFlight.current.set(model.id, task);
    return task;
  }

  function select(index: number) {
    const target = wrapIndex(index, total);
    if (target === requestedIndex) {
      return;
    }
    const model = models[target];
    if (!model) {
      return;
    }

    const now = performance.now();
    if (now - lastChangeAt.current < BURST_MS) {
      setPresenceKey((key) => key + 1);
    }
    lastChangeAt.current = now;

    const direction = changeDirection(requestedIndex, target, total);
    setRequestedIndex(target);
    setAnnouncement(content.changeAnnouncement(model.name, target + 1, total));

    const request = ++latestRequest.current;
    const reveal = () => {
      if (latestRequest.current === request) {
        setShown({ index: target, direction });
      }
    };

    const task = failed.has(model.id) ? null : prefetch(model);
    if (!task) {
      reveal();
      return;
    }
    task.then(reveal, () => {
      markFailed(model.id);
      reveal();
    });
  }

  useEffect(() => {
    if (!railMounted.current) {
      railMounted.current = true;
      return;
    }
    const rail = railRef.current;
    const option = rail?.children[requestedIndex];
    if (!rail || !(option instanceof HTMLElement) || rail.scrollWidth <= rail.clientWidth) {
      return;
    }
    const left = option.offsetLeft - (rail.clientWidth - option.offsetWidth) / 2;
    rail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
  }, [requestedIndex, reducedMotion]);

  function handleConsult(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onConsult(requested.id);
  }

  const duration = reducedMotion ? 0.12 : 0.42;
  const slideVariants: Variants = {
    enter: (direction: 1 | -1) => ({ opacity: 0, x: reducedMotion ? 0 : direction * 28 }),
    center: { opacity: 1, x: 0, transition: { duration, ease: EASE } },
    exit: (direction: 1 | -1) => ({
      opacity: 0,
      x: reducedMotion ? 0 : direction * -18,
      transition: { duration: duration * 0.65, ease: EASE },
    }),
  };
  const nameVariants: Variants = {
    enter: { opacity: 0, y: reducedMotion ? 0 : 10 },
    center: { opacity: 1, y: 0, transition: { duration: reducedMotion ? 0.12 : 0.34, ease: EASE } },
    exit: { opacity: 0, y: reducedMotion ? 0 : -6, transition: { duration: 0.16, ease: EASE } },
  };
  const fade: Variants = {
    enter: { opacity: 0 },
    center: { opacity: 1, transition: { duration: reducedMotion ? 0.12 : 0.36 } },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.inner}>
            <div className={styles.copy}>
              <p className={styles.eyebrow}>{content.eyebrow}</p>
              <h1 id="hero-title" className={styles.title}>
                {content.title}
              </h1>
              <p className={styles.description}>{content.description}</p>
            </div>

            <div className={styles.stage}>
              <div
                ref={stageRef}
                className={styles.visual}
                aria-busy={loading || undefined}
                data-parallax={parallax.enabled || undefined}
                {...parallax.handlers}
              >
                <m.div className={styles.backdrop} style={parallax.background} aria-hidden="true">
                  <AnimatePresence key={`backdrop-${presenceKey}`} initial={false}>
                    <m.span
                      key={displayed.id}
                      className={styles.numeral}
                      variants={fade}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      {pad(shown.index, total)}
                    </m.span>
                  </AnimatePresence>
                </m.div>

                <m.div className={styles.product} style={parallax.product}>
                  <AnimatePresence
                    key={`product-${presenceKey}`}
                    initial={false}
                    custom={shown.direction}
                  >
                    <m.div
                      key={displayed.id}
                      className={styles.slide}
                      custom={shown.direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <StageContent
                        model={displayed}
                        failed={failed.has(displayed.id)}
                        preload={displayed.id === first.id}
                        onLoaded={() => decoded.current.add(displayed.id)}
                        onFailed={() => markFailed(displayed.id)}
                      />
                    </m.div>
                  </AnimatePresence>
                </m.div>

                {loading ? (
                  <p className={styles.loading}>{content.loadingLabel(requested.name)}</p>
                ) : null}
              </div>

              <div className={styles.caption}>
                <p className={styles.captionLabel}>{content.exploringLabel}</p>
                <div className={styles.nameSlot}>
                  <AnimatePresence key={`name-${presenceKey}`} initial={false}>
                    <m.p
                      key={displayed.id}
                      className={styles.name}
                      variants={nameVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      {displayed.name}
                    </m.p>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className={styles.selector}>
              <div className={styles.selectorHead}>
                <p id="hero-selector-label" className={styles.selectorLabel}>
                  {content.selectorLabel}
                </p>
                <p className={styles.position} aria-hidden="true">
                  {formatPosition(requestedIndex, total)}
                </p>
              </div>
              <div className={styles.selectorRow}>
                <button
                  type="button"
                  className={styles.step}
                  aria-label={content.previous}
                  onClick={() => select(requestedIndex - 1)}
                  onPointerEnter={() => prefetch(models[wrapIndex(requestedIndex - 1, total)])}
                >
                  <span aria-hidden="true" className={styles.stepArrow}>
                    ←
                  </span>
                </button>
                <div
                  ref={railRef}
                  className={styles.rail}
                  role="group"
                  aria-labelledby="hero-selector-label"
                >
                  {models.map((model, index) => (
                    <button
                      key={model.id}
                      type="button"
                      className={styles.option}
                      aria-pressed={index === requestedIndex}
                      onClick={() => select(index)}
                      onPointerEnter={() => prefetch(model)}
                      onFocus={() => prefetch(model)}
                    >
                      <span className={styles.optionIndex} aria-hidden="true">
                        {pad(index, total)}
                      </span>
                      <span className={styles.optionName}>{model.name}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={styles.step}
                  aria-label={content.next}
                  onClick={() => select(requestedIndex + 1)}
                  onPointerEnter={() => prefetch(models[wrapIndex(requestedIndex + 1, total)])}
                >
                  <span aria-hidden="true" className={styles.stepArrow}>
                    →
                  </span>
                </button>
              </div>
            </div>

            <div className={styles.actions}>
              <a
                className={`btnPrimary ${styles.cta}`}
                href={`#${FORM_SECTION_ID}`}
                onClick={handleConsult}
              >
                {content.cta}
                <span className="visually-hidden">{content.ctaContext(requested.name)}</span>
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

          <p className="visually-hidden" role="status" aria-live="polite">
            {announcement}
          </p>
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}

type StageContentProps = {
  model: CatalogModel;
  failed: boolean;
  preload: boolean;
  onLoaded: () => void;
  onFailed: () => void;
};

function StageContent({ model, failed, preload, onLoaded, onFailed }: StageContentProps) {
  const content = campaign.hero;

  if (model.image && !failed) {
    return (
      <Image
        className={styles.photo}
        src={withBasePath(model.image.src)}
        alt={model.image.alt}
        fill
        sizes={STAGE_SIZES}
        preload={preload}
        onLoad={onLoaded}
        onError={onFailed}
      />
    );
  }

  const status = failed ? content.imageErrorLabel : content.imagePendingLabel;
  return (
    <div className={styles.plate} role="img" aria-label={`${model.name}: ${status}`}>
      <p className={styles.plateTag} aria-hidden="true">
        <span className={styles.plateAccent} />
        {status}
        <span className={styles.plateNote}>{content.imagePendingNote}</span>
      </p>
      <p className={styles.plateName} aria-hidden="true">
        {model.name}
      </p>
    </div>
  );
}
