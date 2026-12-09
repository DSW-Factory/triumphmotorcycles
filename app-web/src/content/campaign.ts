import type { ApprovedImage } from "@/lib/catalog";

/**
 * Textos de campaña y referencias a recursos visuales.
 * Todos los textos son provisionales y están pendientes de aprobación comercial.
 * Un `null` en una imagen significa material pendiente: la interfaz muestra un
 * espacio reservado identificado como tal.
 */
export const campaign = {
  meta: {
    title: "Triumph Argentina | Tu próxima Triumph empieza acá",
    description:
      "Elegí el modelo que te interesa y el concesionario donde querés recibir asesoramiento.",
  },

  review: {
    banner:
      "Versión de revisión. Logo oficial, fotografías y textos legales pendientes de aprobación.",
  },

  brand: {
    name: "Triumph",
    logo: null as ApprovedImage | null,
    logoPendingLabel: "Logo oficial pendiente",
  },

  header: {
    cta: "Consultar",
    skipToForm: "Ir al formulario de consulta",
  },

  hero: {
    eyebrow: "Triumph Argentina",
    title: "Tu próxima Triumph empieza acá.",
    description:
      "Elegí el modelo que te interesa y el concesionario donde querés recibir asesoramiento.",
    cta: "Quiero recibir información",
    image: null as ApprovedImage | null,
    imagePendingLabel: "Fotografía oficial de campaña pendiente",
  },

  models: {
    eyebrow: "Modelos",
    title: "Elegí tu Triumph.",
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
    title: "Hablemos de tu próxima Triumph.",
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
    title: "Recibimos tu consulta.",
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
