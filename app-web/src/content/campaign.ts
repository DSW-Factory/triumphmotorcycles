import type { ApprovedImage } from "@/lib/catalog";

export type BrandAsset = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

/**
 * Textos de campaña y referencias a recursos visuales.
 * Los textos comerciales son provisionales y están pendientes de aprobación.
 */
export const campaign = {
  meta: {
    title: "Triumph Argentina | Tu próxima Triumph empieza acá",
    description:
      "Elegí el modelo que te interesa y el concesionario donde querés recibir asesoramiento.",
  },

  review: {
    banner:
      "Versión de revisión. Fotografías y textos legales pendientes de aprobación.",
  },

  brand: {
    name: "Triumph",
    /** Lockup horizontal blanco para fondos oscuros (archivo adjunto CMYK neg/white). */
    lockupOnDark: {
      src: "/brand/triumph-lockup-white.svg",
      alt: "Triumph",
      width: 361,
      height: 77,
    } satisfies BrandAsset,
    /** Variante para fondo claro: no suministrada en este kit. */
    lockupOnLight: null as BrandAsset | null,
    /** Emblema / badge triangular (Iso Triumph Pua). */
    badge: {
      src: "/brand/triumph-badge.svg",
      alt: "",
      width: 679,
      height: 607,
    } satisfies BrandAsset,
  },

  header: {
    navModels: "Modelos",
    navConsult: "Consultar",
    skipToForm: "Ir al formulario de consulta",
  },

  hero: {
    eyebrow: "Triumph Argentina",
    title: "TU PRÓXIMA TRIUMPH EMPIEZA ACÁ.",
    description:
      "Elegí el modelo que te interesa y el concesionario donde querés recibir asesoramiento.",
    cta: "QUIERO RECIBIR INFORMACIÓN",
    image: null as ApprovedImage | null,
    imagePendingLabel: "Fotografía oficial de campaña pendiente",
  },

  models: {
    eyebrow: "Modelos",
    title: "ELEGÍ TU TRIUMPH.",
    description:
      "Seleccioná un modelo para completar tu consulta. También podés elegirlo directamente en el formulario.",
    cardCta: "Consultar este modelo",
    selectedLabel: "Seleccionado",
    imagePendingLabel: "Fotografía oficial pendiente",
    selectionAnnouncement: (modelName: string) =>
      `${modelName} seleccionado en el formulario de consulta.`,
  },

  form: {
    eyebrow: "Consulta",
    title: "HABLEMOS DE TU PRÓXIMA TRIUMPH.",
    description:
      "Dejanos tus datos, elegí el modelo y el concesionario de tu preferencia.",
    reviewNotice:
      "Versión de revisión. El envío de consultas todavía no está habilitado. No ingreses datos personales reales.",
    requiredHint: "Los campos marcados con * son obligatorios.",
    labels: {
      firstName: "Nombre",
      lastName: "Apellido",
      phone: "Teléfono",
      email: "Mail",
      modelId: "Modelo de interés",
      dealerId: "Elegir concesionario",
      message: "Mensaje",
    },
    optionalSuffix: "(opcional)",
    modelPlaceholder: "Seleccioná un modelo",
    dealerPlaceholder: "Seleccioná un concesionario",
    messagePlaceholder: "Contanos en qué podemos ayudarte.",
    submit: "Enviar consulta",
    submitting: "Enviando…",
    errorSummaryTitle: "Revisá los siguientes campos:",
    submitErrorTitle: "No pudimos enviar tu consulta.",
    submitErrorKeepData: "Tus datos siguen en el formulario.",
  },

  thanks: {
    mockNotice:
      "Maqueta para revisión visual. Esta pantalla no confirma el registro de ninguna consulta: el envío todavía no está habilitado.",
    title: "RECIBIMOS TU CONSULTA.",
    description:
      "Gracias por tu interés en Triumph. Nuestro equipo se pondrá en contacto con vos.",
    back: "Volver a la landing",
  },

  footer: {
    legalHeading: "Información legal",
    legalPending:
      "Aviso de privacidad y enlaces legales pendientes de aprobación. Se publicarán cuando estén disponibles.",
  },
} as const;