import { withBasePath } from "@/config/site";

/**
 * Fondo opcional detrás del formulario (sin bloque hero encima).
 * Activar cuando existan `/public/images/form-background-*.webp` autorizados.
 */
export const formBackground = {
  /** `false` = superficie clara minimalista (recomendado hasta tener fotos aprobadas). */
  enabled: false,
  desktop: {
    path: "/images/form-background-desktop.webp",
    /** Punto focal para `background-position` (ej. `center right`). */
    position: "center",
    size: "cover" as const,
  },
  mobile: {
    path: "/images/form-background-mobile.webp",
    position: "center",
    size: "cover" as const,
    /**
     * En móvil suele favorecer la conversión un fondo limpio; si `enabled` es true
     * y esto es false, no se carga la imagen en viewports estrechos.
     */
    showImage: false,
  },
} as const;

export function formBackgroundCssVars(): Record<string, string> | undefined {
  if (!formBackground.enabled) {
    return undefined;
  }
  return {
    "--form-bg-desktop": `url(${withBasePath(formBackground.desktop.path)})`,
    "--form-bg-position-desktop": formBackground.desktop.position,
    "--form-bg-desktop-size": formBackground.desktop.size,
    "--form-bg-mobile": `url(${withBasePath(formBackground.mobile.path)})`,
    "--form-bg-position-mobile": formBackground.mobile.position,
    "--form-bg-mobile-size": formBackground.mobile.size,
    "--form-bg-mobile-visible": formBackground.mobile.showImage ? "1" : "0",
  };
}