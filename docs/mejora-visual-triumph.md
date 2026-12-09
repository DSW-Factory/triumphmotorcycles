# Mejora visual — Triumph Landing Argentina

Rama: `cursor/mejora-visual-1efa` (desde `cursor/rebuild-etapa-1-1efa`).  
Alcance: identidad visual, logos oficiales, composición y estilos. **Sin** cambios de alcance funcional (formulario, endpoint 503, catálogo, validaciones).

## 1. Qué observamos en el sitio oficial (`triumphmotorcycles.com.ar`)

**Comprobado en navegador (Chrome headless, 9 dic 2026):**

| Aspecto | Observación |
|---|---|
| Tipografía calculada | `DIN2014-Demi` en `body` (fuente corporativa cargada en el sitio; **no** reutilizada en la landing por falta de licencia web en el kit). |
| Navegación | Menú amplio (Motos, Accesorios, Ropa, etc.) más enlaces secundarios (Concesionarios, Configurar moto, Ofertas, Prueba de conducción). |
| Hero | Imagen ambiental a pantalla casi completa, titular grande en mayúsculas sobre foto, mensaje de campaña rotativo. |
| Paleta | Base oscura en cabecera/hero; rojo en acciones puntuales; mucho blanco en secciones de contenido. |
| Logo | Imagen raster servida desde CDN corporativo (`triumphmotorcycles.co.uk`); proporción horizontal amplia en header. |

**No comprobado / no aplicable a esta landing:**

- Valores exactos de `font-size`, `line-height` y alturas de header en px (no se extrajeron todas las reglas computadas).
- Descarga o reutilización de fotografías del sitio (explícitamente fuera de alcance).
- Equivalencia entre manual PDF 2018 y implementación actual del sitio (no hay PDF en el repositorio).

Capturas de referencia: `docs/capturas/mejora-visual/antes/oficial-1440.png`, `oficial-375.png`, `oficial-inspeccion.json`.

## 2. Diferencias que corregimos (landing anterior vs. propuesta)

| Tema | Antes (rama etapa 1) | Después |
|---|---|---|
| Logo | Texto “Triumph” + rótulo “Logo oficial pendiente” | Lockup horizontal blanco oficial (`triumph-lockup-white.svg`) en header, footer y gracias |
| Header | Un solo botón rojo “Consultar” | Logo proporcionado + nav mínima “Modelos” / “Consultar” (subrayado rojo en la acción principal), sticky con `scroll-padding` |
| Uso del rojo | Botón rojo en header y hero | Rojo reservado a CTA principal (hero + enviar) y acento de “Consultar”; tarjetas con botón contorno negro |
| Hero | Bloque de imagen pendiente alto (~media pantalla en móvil) | Presentación más compacta con franja visual y acento rojo; título en mayúsculas según brief |
| Tipografía / tracking | Labels muy espaciados (`0.14em`) | Tracking moderado (`0.1em`), titulares más acordes al sitio |
| Tarjetas | Botones negros sólidos dominantes | Fondo `surface-card`, botón contorno, selección discreta (barra roja lateral) |
| Formulario | Aviso en franja negra completa | Aviso legible con borde rojo izquierdo sobre fondo blanco |
| Aviso superior | Mencionaba logo pendiente | Solo fotografías y textos legales pendientes |

**Decisiones de diseño (propuestas, no reglas oficiales):**

- Mantener Arial como sustituto de DIN hasta licencia web.
- Ancho máximo `72rem` y márgenes `gutter` ajustados para acercarse a la densidad del sitio sin copiar su menú.
- Clase compartida `.btnPrimary` para CTAs rojos (hero + submit).

## 3. Archivos modificados

**Logos y fuente**

- `brand/source-logos/*.ai` (copiados del adjunto; no se publican)
- `brand/source-logos/README.md`
- `app-web/public/brand/triumph-lockup-white.svg` (+ `.png` respaldo)
- `app-web/public/brand/triumph-badge.svg` (+ `.png` respaldo; favicon)

**Contenido y configuración**

- `app-web/src/content/campaign.ts` — logos, textos en mayúsculas, aviso de revisión
- `app-web/src/config/site.ts` — `MODELS_SECTION_ID`
- `app-web/next.config.ts` — SVG en `next/image` con CSP en sandbox
- `app-web/src/app/layout.tsx` — favicon con ruta bajo `/landing`

**Componentes y estilos**

- `BrandMark.tsx` / `.module.css`
- `SiteHeader.tsx` / `.module.css`
- `Hero.tsx`, `HeroVisual.tsx` + `.module.css` (nuevo)
- `ModelGrid.tsx` / `.module.css`
- `LeadForm.tsx` / `.module.css`
- `Media.module.css`
- `ReviewBanner.module.css`
- `app-web/src/app/gracias/page.module.css`
- `app-web/src/styles/tokens.css`
- `app-web/src/app/globals.css`

**Documentación y capturas**

- `docs/mejora-visual-triumph.md` (este archivo)
- `docs/capturas/mejora-visual/antes/*`
- `docs/capturas/mejora-visual/despues/*`

## 4. Logos integrados

| Archivo adjunto | Rol | Versión web | Uso en UI |
|---|---|---|---|
| `12321_t_lockup_neg_white_CMYK_print_ORIGINAL (1).ai` | Lockup horizontal blanco (neg/white para fondo oscuro) | `public/brand/triumph-lockup-white.svg` (361×77 viewBox recortado) | Header, footer, gracias |
| `Iso Triumph Pua (1).ai` | Emblema / badge | `public/brand/triumph-badge.svg` | Favicon (`layout.tsx`); reserva para usos futuros |

Conversión: PDF embebido en `.ai` → `pdftocairo` + recorte con Inkscape → SVG simplificado (sin scripts ni enlaces externos). PNG de respaldo a 144 dpi.

**Pendiente:** lockup para **fondo claro** (positivo negro) no fue suministrado; `lockupOnLight` permanece `null`.

## 5. Recursos aún pendientes

- Fotografía ambiental de campaña (hero) y fotografía de producto por modelo (catálogo sigue con `image: null`).
- Tipografía DIN con autorización web.
- Textos legales y aviso de privacidad aprobados.
- Variante de logo para fondos claros, si se necesita fuera de header/footer oscuros.

## 6. Pruebas ejecutadas

Desde `app-web/` tras los cambios:

| Comando | Resultado |
|---|---|
| `npm run typecheck` | OK |
| `npm run lint` | OK |
| `npm run test` | OK — 50 pruebas |
| `npm run build` | OK |
| `npm run start` + `curl` | `/landing` 200; logo `/landing/brand/triumph-lockup-white.svg` 200 |

**Navegador (Chrome headless, build de producción en `localhost:3000`):**

Script: `/tmp/e2e/verify.mjs` (misma batería que etapa 1, actualizada implícitamente por nuevos textos/nav).

- **50/50** comprobaciones: 320 / 375 / 768 / 1440 px sin scroll horizontal, logos sin 404, foco/teclado, selección de modelos, validación, envío 503 sin redirección, datos conservados.
- El único mensaje de consola esperado sigue siendo el **503** del endpoint.

**No ejecutado:** Safari/Firefox, lectores de pantalla reales, auditoría WCAG formal, comparación pixel-perfect con Vercel publicado (solo referencia local + capturas del oficial).

## 7. Capturas comparativas

| Estado | Ruta |
|---|---|
| Antes (etapa 1, local) | `docs/capturas/mejora-visual/antes/landing-{320,375,768,1440}.png` |
| Sitio oficial | `docs/capturas/mejora-visual/antes/oficial-{1440,375}.png` |
| Después (mejora visual) | `docs/capturas/mejora-visual/despues/landing-{320,375,768,1440}.png`, `gracias-1440.png` |

## Cómo revisar

```bash
git checkout cursor/mejora-visual-1efa
cd app-web
npm ci && npm run build && npm run start
# http://localhost:3000/landing
```

Comparar lado a lado las carpetas `antes/` y `despues/` en `docs/capturas/mejora-visual/`.