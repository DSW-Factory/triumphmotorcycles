"use client";

import Image from "next/image";
import { LazyMotion, MotionConfig, domAnimation, useReducedMotion, type Transition, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { useRef, useState, type MouseEvent } from "react";
import { FORM_SECTION_ID, MODELS_SECTION_ID, withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { CatalogModel } from "@/lib/catalog";
import { useStageParallax } from "./useStageParallax";
import styles from "./HeroShowroom.module.css";

type HeroShowroomProps = {
  models: CatalogModel[];
  /** Selecciona el modelo en el formulario existente y lleva al visitante hasta él. */
  onConsult: (modelId: string) => void;
};

const STAGE_SIZES = "(min-width: 960px) 58vw, 100vw";
const EASE: Transition["ease"] = [0.22, 1, 0.36, 1];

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

  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());

  const stageRef = useRef<HTMLDivElement>(null);

  const displayed = first;
  const showsPhoto = Boolean(displayed.image) && !failed.has(displayed.id);

  const parallax = useStageParallax(stageRef, reducedMotion, !showsPhoto);

  function markFailed(modelId: string) {
    setFailed((previous) => (previous.has(modelId) ? previous : new Set(previous).add(modelId)));
  }

  function handleConsult(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onConsult(displayed.id);
  }

  const duration = reducedMotion ? 0.12 : 0.42;
  const fade: Variants = {
    initial: { opacity: 0, y: reducedMotion ? 0 : 8 },
    animate: { opacity: 1, y: 0, transition: { duration, ease: EASE } },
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
                data-parallax={parallax.enabled || undefined}
                {...parallax.handlers}
              >
                <m.div className={styles.backdrop} style={parallax.background} aria-hidden="true">
                  <span className={styles.numeral}>{pad(0, total)}</span>
                </m.div>

                <m.div className={styles.product} style={parallax.product} variants={fade} initial="initial" animate="animate">
                  <div className={styles.slide}>
                    <StageContent
                      model={displayed}
                      failed={failed.has(displayed.id)}
                      preload
                      onFailed={() => markFailed(displayed.id)}
                    />
                  </div>
                </m.div>
              </div>

              <div className={styles.caption}>
                <p className={styles.captionLabel}>{content.exploringLabel}</p>
                <p className={styles.name}>{displayed.name}</p>
              </div>
            </div>

            <div className={styles.actions}>
              <a
                className={`btnPrimary ${styles.cta}`}
                href={`#${FORM_SECTION_ID}`}
                onClick={handleConsult}
              >
                {content.cta}
                <span className="visually-hidden">{content.ctaContext(displayed.name)}</span>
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
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}

type StageContentProps = {
  model: CatalogModel;
  failed: boolean;
  preload: boolean;
  onFailed: () => void;
};

function StageContent({ model, failed, preload, onFailed }: StageContentProps) {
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