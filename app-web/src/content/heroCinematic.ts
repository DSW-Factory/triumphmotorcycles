/**
 * Contenido y geometría del hero — fiel al HTML `triumph-hero-1y3.html`.
 * Tipografía: se aplica DIN vía `var(--font-sans)` en los estilos del componente.
 */

export const HERO_CINEMATIC_IMAGE = {
  src: "/images/hero/tiger-sport-800-hero.webp",
  aspectRatio: 1.396078431372549,
  naturalWidth: 1424,
  alt: "Triumph Tiger Sport 800",
} as const;

export const HERO_CINEMATIC_REL = {
  faro: [0.838, 0.365],
  tanque: [0.585, 0.46],
  motor: [0.6, 0.6],
  rueda: [0.853, 0.8],
  parabrisas: [0.765, 0.15],
  escape: [0.215, 0.692],
  asiento: [0.338, 0.397],
} as const;

export type HeroCinematicKeyframe = {
  focal: readonly [number, number];
  scale: number;
};

export const HERO_CINEMATIC_KEYFRAMES: HeroCinematicKeyframe[] = [
  { focal: [0.5, 0.5], scale: 1 },
  { focal: HERO_CINEMATIC_REL.faro, scale: 2.7 },
  { focal: HERO_CINEMATIC_REL.tanque, scale: 2.5 },
  { focal: HERO_CINEMATIC_REL.motor, scale: 2.6 },
  { focal: HERO_CINEMATIC_REL.rueda, scale: 2.7 },
  { focal: [0.5, 0.5], scale: 1 },
];

/** Misma tabla PT del script del HTML. */
export const HERO_CINEMATIC_HOTSPOTS = [
  {
    id: "faro" as const,
    stage: 1,
    lineDeg: -35,
    labelOffsetX: 60,
    labelOffsetY: -62,
    label: "Óptica LED",
    final: [20, 55, 12] as const,
  },
  {
    id: "tanque" as const,
    stage: 2,
    lineDeg: -140,
    labelOffsetX: -215,
    labelOffsetY: -85,
    label: "Tanque · 800",
    final: [-100, -60, -114] as const,
  },
  {
    id: "motor" as const,
    stage: 3,
    lineDeg: 40,
    labelOffsetX: 60,
    labelOffsetY: 60,
    label: "Motor tricilíndrico 798 cc",
    final: [110, -235, 52] as const,
  },
  {
    id: "rueda" as const,
    stage: 4,
    lineDeg: -40,
    labelOffsetX: -250,
    labelOffsetY: -60,
    label: "Doble disco delantero",
    final: [60, -80, 78] as const,
  },
  {
    id: "parabrisas" as const,
    stage: 9,
    lineDeg: -30,
    labelOffsetX: 60,
    labelOffsetY: -58,
    label: "Parabrisas regulable",
    final: [-150, -235, -52] as const,
  },
  {
    id: "escape" as const,
    stage: 9,
    lineDeg: 60,
    labelOffsetX: -40,
    labelOffsetY: 72,
    label: "Escape lateral",
    final: [-135, -215, -108] as const,
    finalNarrow: [100, -75, 60] as const,
  },
  {
    id: "asiento" as const,
    stage: 9,
    lineDeg: -60,
    labelOffsetX: -20,
    labelOffsetY: -100,
    label: "Asiento y cola",
    final: [-120, -150, -95] as const,
  },
];

export type HeroCinematicCaption = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: "intro" | "finale";
};

export const HERO_CINEMATIC_STAGE_LABELS = [
  "Diseño",
  "Frente",
  "Carácter",
  "Corazón",
  "Agarre",
  "Tiger Sport 800",
] as const;

export const HERO_CINEMATIC_BACKDROP_TITLE = "TIGER SPORT 800";

export const HERO_CINEMATIC_CAPTIONS: HeroCinematicCaption[] = [
  {
    eyebrow: "Nueva Tiger Sport 800",
    title: "Escapá de todo.",
    description: "Scrolleá y recorré cada detalle.",
    actions: "intro",
  },
  {
    eyebrow: "Frente",
    title: "Mirada afilada.",
    description: "Óptica LED y parabrisas alto para viajar sin cansancio.",
  },
  {
    eyebrow: "Carácter",
    title: "El 800 en el tanque.",
    description: "Líneas musculosas y colores que se ven desde lejos.",
  },
  {
    eyebrow: "Corazón",
    title: "Motor tricilíndrico.",
    description: "Entrega suave abajo y con fuerza arriba.",
  },
  {
    eyebrow: "Agarre",
    title: "Frenos y llantas.",
    description: "Doble disco delantero para frenar con confianza.",
  },
  {
    eyebrow: "Tiger Sport 800",
    title: "Todo bajo control.",
    description: "Una moto, cada detalle pensado.",
    actions: "finale",
  },
];

export const HERO_CINEMATIC_LINKS = {
  discover: "https://www.triumphmotorcycles.com.ar/bikes/adventure/tiger-sport/tiger-sport-800-2025",
  configure:
    "https://www.triumphmotorcycles.com.ar/configure/bike/30b541e4-4835-4357-900f-ac15cb4e4002/configure",
} as const;

export const HERO_CINEMATIC_STATS = {
  displacement: 798,
  cylinders: 3,
  technologies: 5,
} as const;

export const HERO_CINEMATIC_SCROLL_VH = 620;

export const HERO_CINEMATIC_CHROME = {
  brand: "TRIUMPH",
  model: "Tiger Sport 800",
} as const;