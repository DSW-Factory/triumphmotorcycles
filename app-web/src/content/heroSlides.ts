/**
 * Diapositivas del hero fotográfico (ambientación). Sin vínculo a modelId del catálogo.
 */
export type HeroSlide = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Punto focal para object-fit: cover (escritorio). */
  objectPosition: string;
  /** Punto focal en viewport estrecho. */
  objectPositionNarrow: string;
};

export const heroSlides: HeroSlide[] = [
  {
    src: "/images/hero/tiger-sport-800-my25.webp",
    alt: "Triumph Tiger Sport 800 en ruta forestal.",
    width: 750,
    height: 500,
    objectPosition: "68% 42%",
    objectPositionNarrow: "72% 38%",
  },
  {
    src: "/images/hero/tiger-1200-alpine-cw4i8618.webp",
    alt: "Detalle de la Triumph Tiger 1200 Alpine Edition.",
    width: 640,
    height: 427,
    objectPosition: "58% 48%",
    objectPositionNarrow: "52% 45%",
  },
  {
    src: "/images/hero/tiger-1200-alpine-cw4i9848.webp",
    alt: "Primer plano de carenado Triumph Tiger en entorno natural.",
    width: 750,
    height: 500,
    objectPosition: "55% 40%",
    objectPositionNarrow: "48% 42%",
  },
];