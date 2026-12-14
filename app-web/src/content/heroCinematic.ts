/**
 * Contenido y geometría del hero cinematográfico (referencia: triumph-hero HTML).
 * Etiquetas HUD genéricas: sin prestaciones, cilindrada ni cifras no confirmadas.
 */

export const HERO_CINEMATIC_IMAGE = {
  src: "/images/hero/tiger-660-sport-cinematic.jpg",
  /** Relación de aspecto natural de la fotografía en portada. */
  aspectRatio: 1024 / 683,
  alt: "",
} as const;

/** Puntos de interés en coordenadas relativas 0–1 sobre la imagen (calibración visual). */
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

/** Etapas de zoom (índice 0 = vista completa inicial, 5 = vista completa final + HUD). */
export const HERO_CINEMATIC_KEYFRAMES: HeroCinematicKeyframe[] = [
  { focal: [0.5, 0.5], scale: 1 },
  { focal: HERO_CINEMATIC_REL.faro, scale: 2.7 },
  { focal: HERO_CINEMATIC_REL.tanque, scale: 2.5 },
  { focal: HERO_CINEMATIC_REL.motor, scale: 2.6 },
  { focal: HERO_CINEMATIC_REL.rueda, scale: 2.7 },
  { focal: [0.5, 0.5], scale: 1 },
];

export type HeroCinematicHotspot = {
  id: keyof typeof HERO_CINEMATIC_REL;
  /** Etapa en la que aparece (1–4) o 9 solo en vista final. */
  stage: number;
  lineDeg: number;
  labelOffsetX: number;
  labelOffsetY: number;
  label: string;
  /** Posición alternativa en vista final [deg, lx, ly] */
  final?: readonly [number, number, number];
  /** Posición final en viewport estrecho, si difiere */
  finalNarrow?: readonly [number, number, number];
};

export const HERO_CINEMATIC_HOTSPOTS: HeroCinematicHotspot[] = [
  { id: "faro", stage: 1, lineDeg: -35, labelOffsetX: 60, labelOffsetY: -62, label: "Faro" },
  {
    id: "tanque",
    stage: 2,
    lineDeg: -140,
    labelOffsetX: -215,
    labelOffsetY: -85,
    label: "Tanque",
    final: [-100, -60, -114],
  },
  {
    id: "motor",
    stage: 3,
    lineDeg: 40,
    labelOffsetX: 60,
    labelOffsetY: 60,
    label: "Motor",
    final: [110, -235, 52],
  },
  {
    id: "rueda",
    stage: 4,
    lineDeg: -40,
    labelOffsetX: -250,
    labelOffsetY: -60,
    label: "Rueda delantera",
    final: [60, -80, 78],
  },
  {
    id: "parabrisas",
    stage: 9,
    lineDeg: -30,
    labelOffsetX: 60,
    labelOffsetY: -58,
    label: "Parabrisas",
    final: [-150, -235, -52],
  },
  {
    id: "escape",
    stage: 9,
    lineDeg: 60,
    labelOffsetX: -40,
    labelOffsetY: 72,
    label: "Escape",
    final: [-135, -215, -108],
    finalNarrow: [100, -75, 60],
  },
  {
    id: "asiento",
    stage: 9,
    lineDeg: -60,
    labelOffsetX: -20,
    labelOffsetY: -100,
    label: "Asiento",
    final: [-120, -150, -95],
  },
];

export type HeroCinematicCaption = {
  eyebrow: string;
  title: string;
  description: string;
  /** Primera diapositiva incluye acciones en el componente. */
  hasActions?: boolean;
};

export const HERO_CINEMATIC_STAGE_LABELS = [
  "Diseño",
  "Frente",
  "Carácter",
  "Corazón",
  "Agarre",
  "For the ride",
] as const;

export const HERO_CINEMATIC_BACKDROP_TITLE = "TIGER 660 SPORT";

export const HERO_CINEMATIC_CAPTIONS: HeroCinematicCaption[] = [
  {
    eyebrow: "Triumph Argentina",
    title: "ELEGÍ TU PRÓXIMA TRIUMPH.",
    description: "Scrolleá y recorré cada detalle de la experiencia.",
    hasActions: true,
  },
  {
    eyebrow: "Frente",
    title: "MIRADA AFILADA.",
    description: "Líneas precisas y presencia en ruta.",
  },
  {
    eyebrow: "Carácter",
    title: "IDENTIDAD EN CADA CURVA.",
    description: "Diseño británico con actitud contemporánea.",
  },
  {
    eyebrow: "Corazón",
    title: "INGENIERÍA TRIUMPH.",
    description: "Precisión mecánica pensada para la conducción.",
  },
  {
    eyebrow: "Agarre",
    title: "CONFIANZA AL FRENAR.",
    description: "Equilibrio y control en cada kilómetro.",
  },
  {
    eyebrow: "For the ride",
    title: "LISTA PARA TU PRÓXIMO VIAJE.",
    description: "FOR THE RIDE.",
  },
];

/** Alto del track de scroll en unidades vh (referencia HTML: 620). */
export const HERO_CINEMATIC_SCROLL_VH = 620;