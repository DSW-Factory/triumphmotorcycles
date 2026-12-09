# app-web — Triumph Argentina landing (Etapa A)

Aplicación Next.js (App Router + TypeScript) con `basePath: /landing`.

## Versiones fijadas

| Paquete | Versión | Notas |
|---|---|---|
| next | 16.5.0 | `latest` estable en npm al inicializar |
| react / react-dom | 19.3.1 | peer de Next 16.5 |
| typescript | 5.9.3 | estricto |
| zod | 4.6.7 | esquema compartido cliente/servidor |
| libphonenumber-js | 1.13.18 | teléfono con región AR |
| vitest | 3.2.4 | tests unitarios (4.x falló resolución npm en este entorno) |
| eslint | 9.39.5 | compatible con `eslint-config-next@16.5.0` |

Lockfile: `package-lock.json`.

## Rutas

| Externa | Archivo |
|---|---|
| `/landing` | `src/app/page.tsx` |
| `/landing/gracias` | `src/app/gracias/page.tsx` |
| `/landing/api/leads` | `src/app/api/leads/route.ts` |

## Cómo ejecutar

```bash
cp .env.example .env.local
# DEMO_MODE=true solo fuera de producción
npm install
npm run dev
```

Abrir `http://localhost:3000/landing` (desde la raíz `/` hay redirección automática). Probar `?modelo=speed-400`.

```bash
npm run typecheck
npm run test
npm run build
npm run lint
```

## Contratos de etapa A

- Catálogo único: `data/catalogo-inicial.json` (symlink a `../data/catalogo-inicial.json`).
- Selección de modelo (tarjeta o query) precompleta el formulario **sin enviar**.
- Sin almacenamiento real: `POST /landing/api/leads` responde **503** con mensaje explícito, salvo `DEMO_MODE=true` en entorno no productivo (banner visible; no persiste PII).
- No redirige a `/gracias` si el endpoint falla.
- Tipografía: Arial del sistema. Rojo CTA `#CD192D`. Wordmark tipográfico provisional hasta logos oficiales en `brand/`.
- Fotografía de campaña: placeholder; no se inventan imágenes.

## Qué funciona

- Landing responsive (móvil/escritorio) alineada al prototipo UX.
- 7 modelos + 10 concesionarios desde el catálogo.
- Formulario con labels, autocomplete, teclado tel/email, errores por campo y resumen.
- Página de gracias con `noindex`.
- Tests unitarios de catálogo y esquema.

## Pendiente (fuera de etapa A)

- Assets oficiales de marca y fotografía DAM.
- Confirmación del JSON de concesionarios del brief.
- Textos legales / privacidad aprobados.
- Etapa B: Supabase, RLS, panel editorial.
- Etapa C: persistencia, outbox, Turnstile, notificaciones a destinos aprobados.
- Etapa D: GA4, E2E, despliegue Vercel + proxy `/landing`.
