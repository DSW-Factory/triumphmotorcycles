# Hero fotográfico con slideshow (portada)

Fecha: 2026-12-10 · App: `app-web/`

## Alcance

- Portada de ancho completo con tres fotografías de ambientación (no catálogo).
- Texto y botones HTML estables; fundido cruzado ~800 ms; avance cada 6 s.
- Controles: anterior, siguiente, indicadores, pausa/reanudar.
- CTA «Consultar este modelo» **no** selecciona modelo por slide ni usa el primer ítem del catálogo.

## Fotografías

Ver `app-web/public/images/hero/README.md` (mapeo a nombres originales y resoluciones actuales).

**Pendiente:** versiones de mayor resolución para pantallas anchas (~1920 px ancho mínimo recomendado).

**Pendiente comercial:** la etiqueta «Consultar este modelo» con fotos que no corresponden al catálogo de consulta (Speed 400, Scrambler, etc.).

## Implementación

| Pieza | Ubicación |
|---|---|
| Diapositivas (src, focal) | `src/content/heroSlides.ts` |
| Componente | `src/components/HeroShowroom.tsx`, `.module.css` |
| Textos controles | `campaign.hero.slideshow` |
| Scroll al formulario sin forzar modelo | `LeadExperience.handleHeroConsult` |

Comportamiento accesibilidad: sin avance automático con `prefers-reduced-motion`; pausa por usuario hasta reanudar; temporizador suspendido si pestaña oculta o hero fuera de viewport; pausa al usar teclado en controles.

## Verificación ejecutada

```bash
cd app-web && npm run typecheck && npm run lint && npm test && npm run build
```

Capturas: `docs/capturas/hero-fotografico/` (generadas con `app-web/scripts/capture-hero-slides.mjs`).

## Pendiente de verificación manual

- Video del ciclo automático y pausa en navegador real.
- Revisión visual en Vercel con las tres diapositivas en 320 / 375 / escritorio.