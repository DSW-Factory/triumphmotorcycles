export type BrandAsset = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type LegalLink = {
  label: string;
  href: string;
};

export type SocialNetwork = "facebook" | "x" | "youtube";

export type SocialLink = {
  label: string;
  href: string;
  network: SocialNetwork;
};

/**
 * Textos de campaña y referencias a recursos visuales.
 * Los textos comerciales y legales marcados como pendientes requieren aprobación.
 */
export const campaign = {
  meta: {
    title: "Triumph Argentina | Tu próxima Triumph empieza acá",
    description:
      "Completá tus datos, elegí tu modelo y seleccioná tu concesionario. Nos pondremos en contacto con vos.",
  },

  brand: {
    name: "Triumph",
    lockupOnDark: {
      src: "/brand/triumph-lockup-white.png",
      alt: "Triumph",
      width: 1084,
      height: 231,
    } satisfies BrandAsset,
    lockupOnLight: null as BrandAsset | null,
    badge: {
      src: "/brand/triumph-badge.png",
      alt: "",
      width: 2037,
      height: 1823,
    } satisfies BrandAsset,
  },

  header: {
    skipToForm: "Ir al formulario de consulta",
  },

  form: {
    title: "Tu próxima Triumph empieza acá.",
    titleLines: ["Tu próxima Triumph", "empieza acá."] as const,
    description:
      "Completá tus datos, elegí tu modelo y seleccioná tu concesionario. Nos pondremos en contacto con vos.",
    reviewNotice:
      "Versión de revisión. El envío de consultas todavía no está habilitado. No ingreses datos personales reales.",
    requiredHint: "Los campos marcados con * son obligatorios.",
    labels: {
      firstName: "Nombre",
      lastName: "Apellido",
      phone: "Teléfono",
      email: "Correo electrónico",
      modelId: "Modelo de interés",
      dealerId: "Concesionario",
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
    privacy: {
      version: "pendiente-1",
      /** Hasta aprobar el texto legal definitivo, el checkbox es visible pero no bloquea el envío en revisión. */
      requireConsent: false,
      consentLabel:
        "Leí y acepto la política de privacidad y el tratamiento de mis datos para esta consulta.",
      consentError: "Necesitamos tu consentimiento para gestionar la consulta.",
      links: [] as LegalLink[],
      linksPending:
        "Enlaces a política de privacidad y textos legales pendientes de aprobación por Triumph Argentina.",
    },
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
    navLinks: [
      {
        label: "Contacto",
        href: "https://www.triumphmotorcycles.com.ar/global-content/contact-us",
      },
      {
        label: "Legal",
        href: "https://www.triumphmotorcycles.com.ar/global-content/terms-and-conditions",
      },
      {
        label: "Mapa del sitio",
        href: "https://www.triumphmotorcycles.com.ar/global-content/sitemap",
      },
    ] satisfies LegalLink[],
    social: [
      {
        label: "Facebook",
        href: "https://www.facebook.com/triumphmotorcyclesargentina",
        network: "facebook",
      },
      {
        label: "X",
        href: "https://x.com/OfficialTriumph",
        network: "x",
      },
      {
        label: "YouTube",
        href: "https://youtube.com/OfficialTriumph/",
        network: "youtube",
      },
    ] satisfies SocialLink[],
    copyright: (year: number) => `© ${year} Triumph Motorcycles`,
  },
} as const;