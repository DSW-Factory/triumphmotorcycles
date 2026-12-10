"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { type MouseEvent } from "react";
import { FORM_SECTION_ID, MODELS_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { CatalogModel } from "@/lib/catalog";
import styles from "./HeroShowroom.module.css";

type HeroShowroomProps = {
  models: CatalogModel[];
  /** Selecciona el modelo en el formulario existente y lleva al visitante hasta él. */
  onConsult: (modelId: string) => void;
};

export function HeroShowroom(props: HeroShowroomProps) {
  const [first] = props.models;
  return first ? <Showroom {...props} first={first} /> : null;
}

function Showroom({ first, onConsult }: HeroShowroomProps & { first: CatalogModel }) {
  const content = campaign.hero;

  function handleConsult(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onConsult(first.id);
  }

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

            <div className={styles.actions}>
              <a
                className={`btnPrimary ${styles.cta}`}
                href={`#${FORM_SECTION_ID}`}
                onClick={handleConsult}
              >
                {content.cta}
                <span className="visually-hidden">{content.ctaContext(first.name)}</span>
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