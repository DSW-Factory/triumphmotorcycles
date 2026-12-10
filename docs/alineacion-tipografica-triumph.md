# Alineación tipográfica con Triumph Argentina

Fecha: 2026-12-10 · Rama: `cursor/typography-align-1efa` · App: `app-web/`

## 1. Fuente identificada y evidencia

| Aspecto | Sitio oficial (`triumphmotorcycles.com.ar`) | Landing (esta entrega) |
|---|---|---|
| Familia declarada | `DIN2014-Demi-kruso` / `DIN2014-Demi` | Misma pila en `--font-sans` |
| Origen archivos | `/triumph-website/fonts/354CB7_*.{woff2,woff,ttf}` | **No incluidos** (sin licencia en el kit) |
| Renderizado sin archivos locales | DIN (servido por el sitio) | **Arial** (fallback explícito en la pila) |

**Evidencia**

- Inspección automatizada guardada en `docs/capturas/tipografia/oficial-inspeccion.json` (nav, CTA textual, titular de contenido).
- Captura y `computed-styles` del home oficial: `docs/capturas/tipografia/oficial/`.
- Capturas de la landing local tras el cambio: `docs/capturas/tipografia/landing/` (1440, 768, 375, 320 px).

**Referencia editorial** (sección citada por marca): titular en estilo oración, peso 300, ~35 px / 44 px de interlineado, `letter-spacing: 0.5px`, sin `text-transform` forzado.

## 2. Declarado vs renderizado

- **Oficial:** la familia DIN se carga vía `@font-face` del sitio corporativo; DevTools / Playwright reportan `DIN2014-Demi-kruso` como familia activa.
- **Landing:** `app-web/src/styles/fonts.css` declara la familia corporativa pero los `@font-face` permanecen **comentados** hasta recibir archivos autorizados. Con la pila actual, el motor usa **Arial** como primer archivo disponible; la cadena CSS ya incluye los nombres DIN para activarse sin cambios de componentes cuando existan los `.woff2`.

Muestra landing (1440 px, build local):

```json
"heroTitle": {
  "fontFamily": "DIN2014-Demi-kruso, DIN2014-Demi, Arial, …",
  "fontWeight": "300",
  "fontSize": "40px",
  "lineHeight": "50.28px",
  "letterSpacing": "0.5px",
  "textTransform": "none"
}
```

## 3. Archivos de fuentes

| Estado | Detalle |
|---|---|
| Utilizados | Ningún binario DIN en el repositorio |
| Pendientes | Ver `brand/fonts/README.md` (pesos 300, 400, 500, 700 → `app-web/public/fonts/din/`) |
| Integración | Descomentar bloques en `app-web/src/styles/fonts.css` |

No se hotlinkearon ni extrajeron fuentes del sitio oficial.

## 4. Tokens y componentes modificados

**Tokens globales** — `app-web/src/styles/tokens.css`

- Pila `--font-sans` con DIN + Arial provisional.
- Pesos 300 / 400 / 500 / 700.
- Escala alineada al hero oficial (`--text-display`, `--line-height-display`, `--tracking-display: 0.5px`).
- `--tracking-action` para nav principal en mayúsculas (como el sitio).

**Carga** — `app-web/src/styles/fonts.css` (plantilla `@font-face`), import en `globals.css`.

**Contenido** — `app-web/src/content/campaign.ts`: titulares y CTAs principales en estilo oración; nombres de modelo sin cambios.

**Estilos por componente** (se eliminó la regla general de mayúsculas en titulares):

- `HeroShowroom.module.css`, `ModelGrid.module.css`, `LeadForm.module.css`, `gracias/page.module.css`
- `SiteHeader.module.css` — **mantiene** `text-transform: uppercase` solo en navegación (equivalente a nav principal del sitio). Peso **700** provisional con fallback Arial; en el oficial la misma presencia viene de `DIN2014-Demi` con `font-weight: 400` (inspección `header__primary-nav-link`, `letter-spacing: normal`).
- `SiteFooter.module.css`, `Media.module.css`, `BrandMark.module.css`, `SkipLink.module.css`
- `globals.css` — `.btnPrimary` sin mayúsculas ni tracking amplio.

**Scripts de verificación** (no dependencia del proyecto): `app-web/scripts/capture-typography.mjs`, `capture-official-typography.mjs`.

## 5. Capturas comparativas

| Archivo | Descripción |
|---|---|
| `docs/capturas/tipografia/oficial/oficial-1440-home.png` | Portada sitio oficial |
| `docs/capturas/tipografia/landing/landing-1440.png` | Portada landing (post-cambio) |
| `docs/capturas/tipografia/landing/landing-768.png` | Tablet |
| `docs/capturas/tipografia/landing/landing-375.png` | Móvil |
| `docs/capturas/tipografia/landing/landing-320.png` | Móvil estrecho |
| `docs/capturas/tipografia/landing/computed-styles.json` | Estilos calculados landing |
| Referencia adjunta (hilo) | Sección “Tu ruta a los mandos…” |

## 6. Pruebas ejecutadas

```bash
cd app-web
npm run typecheck   # OK
npm run lint        # OK
npm test            # 53 tests OK
npm run build       # OK
node scripts/capture-typography.mjs      # capturas + computed-styles
node scripts/capture-official-typography.mjs
```

## Qué quedó alineado vs pendiente

**Igualado a la referencia (comportamiento y jerarquía)**

- Capitalización editorial en oración en hero, grilla, formulario y gracias.
- Pesos livianos (300) en titulares de contenido; 400 en cuerpo y controles.
- Interlineado y tracking del titular hero acordes a la muestra oficial.
- Mayúsculas solo donde el sitio las usa de forma localizada (nav del header).
- `font: inherit` en controles de formulario (global).

**Pendiente de marca / verificación en Vercel con DIN real**

- Incorporar archivos `.woff2` licenciados y activar `@font-face`.
- Confirmar en producción que el **renderizado** deja de usar Arial (no solo la declaración CSS).
- Revisión comercial de textos (siguen marcados como provisionales en `campaign.ts`).

**Criterio:** al navegar entre el sitio oficial y la landing, la jerarquía tipográfica y la capitalización ya no deben percibirse como plantilla ajena; la diferencia restante hasta recibir DIN es documentada y no se presenta como tipografía oficial.