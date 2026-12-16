import { withBasePath } from "@/config/site";

/**
 * Panel visual izquierdo del formulario (escritorio).
 * Recursos en `/public/images/form-split-*` derivados del material de campaña.
 */
export const formSplitVisual = {
  enabled: true,
  image: {
    src: "/images/form-split-tiger-1200-action.webp",
    width: 1200,
    height: 1678,
    alt: "Motocicleta Triumph Tiger 1200 en ruta de tierra",
  },
} as const;

export function formSplitVisualEnabled(): boolean {
  return formSplitVisual.enabled;
}

export function formSplitImageSrc(): string {
  return withBasePath(formSplitVisual.image.src);
}