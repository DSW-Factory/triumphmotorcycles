# Fondo opcional del formulario

Colocar aquí recursos autorizados (no inventar fotografías externas):

| Archivo | Uso | Especificación |
|---|---|---|
| `form-background-desktop.webp` | Escritorio | 1600×1200 px (4:3), ideal &lt; 300 KB |
| `form-background-mobile.webp` | Móvil (opcional) | 900×1200 px (3:4), ideal &lt; 180 KB |

Activar en `src/config/formBackground.ts` (`enabled: true`). Si faltan los archivos, el diseño usa superficie clara sin romper el layout.

## Panel lateral del formulario (split)

Columna visual en el layout dividido (`LeadForm.module.css`: `object-fit: cover`, proporción vertical ~5:7).

| Archivo | Uso | Especificación |
|---|---|---|
| `../video/form-split-tierra.mp4` | Video en loop en la columna izquierda | 800×1120 px (5:7), MP4/WebM ≤ 40 MB |
| `form-split-tiger-1200-action.webp` | Póster del video / fallback `prefers-reduced-motion` | 731×1024 px (≈5:7), WebP/JPEG/PNG ≤ 5 MB |
| `form-split-tiger-1200-action@2x.webp` | Fuente retina opcional para el póster | Misma proporción, mayor resolución |

En `/admin/form` y API: 800×1120 es orientativo; se aceptan otras proporciones y tamaños si el formato es válido y el archivo se decodifica (adaptación visual con `object-fit: cover`).

Configuración: `src/config/formSplitVisual.ts` (`enabled: true`).