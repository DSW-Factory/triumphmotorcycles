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
    /** Lockup horizontal blanco para fondos oscuros (export PNG oficial adjunto). */
    lockupOnDark: {
      src: "/brand/triumph-lockup-white.png",
      alt: "Triumph",
      width: 1084,
      height: 231,
    } satisfies BrandAsset,
    /** Variante para fondo claro: no suministrada en este kit. */
    lockupOnLight: null as BrandAsset | null,
    /** Emblema / badge triangular (Iso Triumph Pua, export PNG oficial adjunto). */
    badge: {
      src: "/brand/triumph-badge.png",
      alt: "",
      width: 2037,
      height: 1823,
    } satisfies BrandAsset,
  },

  header: {
    navModels: "Modelos",
    navConsult: "Consultar",
    skipToForm: "Ir al formulario de consulta",
  },

  /** Showroom interactivo de la portada. Textos propuestos, pendientes de aprobación comercial. */
  hero: {
    eyebrow: "Triumph Argentina",
    title: "ELEGÍ TU PRÓXIMA TRIUMPH.",
    description: "Explorá los modelos y conectá con el concesionario de tu preferencia.",
    cta: "CONSULTAR ESTE MODELO",
    ctaContext: (modelName: string) => `: ${modelName}`,
    secondary: "VER TODOS LOS MODELOS",
    exploringLabel: "Modelo en exploración",
    selectorLabel: "Modelos para explorar",
    previous: "Modelo anterior",
    next: "Modelo siguiente",
    imagePendingLabel: "Fotografía oficial pendiente",
    imagePendingNote: "Versión de revisión",
    imageErrorLabel: "No pudimos cargar la imagen",
    loadingLabel: (modelName: string) => `Cargando ${modelName}…`,
    changeAnnouncement: (modelName: string, position: number, total: number) =>
      `${modelName}. Modelo ${position} de ${total}.`,
  },

  models: {
    eyebrow: "Modelos",
    title: "TODOS LOS MODELOS.",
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