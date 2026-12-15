/**
 * Publicación futura en el dominio corporativo.
 * La app se despliega como artefacto Next.js; el equipo de Triumph debe enrutar
 * la URL elegida (p. ej. `/contacto`) hacia este servicio o integrar el build
 * en su plataforma.
 */
export const deployment = {
  officialOrigin: "https://www.triumphmotorcycles.com.ar",
  /** Ruta prevista en producción (definir con el cliente). */
  publicPath: "/contacto",
  /**
   * URL canónica absoluta cuando la landing viva en `publicPath`.
   * Vacío durante revisión en Vercel (metadata usa ruta relativa).
   */
  canonicalUrl:
    process.env.NEXT_PUBLIC_CANONICAL_URL?.trim() || "",
} as const;