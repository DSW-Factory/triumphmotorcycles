# Fondo opcional del formulario

Colocar aquí recursos autorizados (no inventar fotografías externas):

| Archivo | Uso | Especificación |
|---|---|---|
| `form-background-desktop.webp` | Escritorio | 1600×1200 px (4:3), ideal &lt; 300 KB |
| `form-background-mobile.webp` | Móvil (opcional) | 900×1200 px (3:4), ideal &lt; 180 KB |

Activar en `src/config/formBackground.ts` (`enabled: true`). Si faltan los archivos, el diseño usa superficie clara sin romper el layout.

## Panel lateral del formulario (split)

| Archivo | Uso |
|---|---|
| `form-split-tiger-1200-action.webp` | Columna izquierda en escritorio (~1200×1678) |
| `form-split-tiger-1200-action@2x.webp` | Fuente retina opcional (respaldar re-export si se reemplaza el 1x) |

Configuración: `src/config/formSplitVisual.ts` (`enabled: true`).