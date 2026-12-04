# Aceptación y pendientes

## Confirmado por el cliente

- Formulario de siete campos (nombre, apellido, teléfono, mail, modelo, concesionario, mensaje).
- Siete modelos iniciales y diez concesionarios.
- Modelos modificables con el tiempo.
- Un usuario editor para componentes principales.
- Redirección a agradecimiento tras registro exitoso.
- Publicación bajo `www.triumphmotorcycles.com.ar/landing`.

## Propuesto (no aprobado todavía)

- Seis campos obligatorios + mensaje opcional (máx. 2000).
- Persistencia de leads, outbox, Turnstile, GA4 `generate_lead`.
- Textos de hero/formulario/gracias mostrados en el prototipo.
- Stack: Next.js + Vercel + Supabase.

## Pendiente de cliente / marca / legal

- Destinatarios reales de notificación (no inventar correos).
- CRM, responsable legal, ruta de publicación autorizada.
- Fotografías oficiales de campaña (DAM / cliente).
- Logos master FTR y tipografía DIN con licencia web.
- Aviso de privacidad y textos legales aprobados.
- Confirmación del catálogo de concesionarios del brief vs. red pública.
- IDs de GA4/GTM y criterio de privacidad.
- MFA del editor y procedimiento de recuperación.

## Criterios de aceptación — Etapa A

- [x] `app-web` arranca con `basePath: /landing`.
- [x] Landing, formulario y `/landing/gracias` renderizan.
- [x] Catálogo único desde `data/catalogo-inicial.json` (7 modelos + 10 concesionarios).
- [x] Selección de modelo (CTA o `?modelo=`) precompleta el formulario sin enviar.
- [x] Validación accesible de campos; Unicode en nombres.
- [x] POST `/landing/api/leads` no simula éxito productivo; falla por falta de configuración o usa demo no productiva con banner.
- [x] Sin fotografías inventadas, precios, destinatarios ni textos legales reales.
- [x] `build`, `typecheck` y tests unitarios disponibles pasan.

### Verificación ejecutada (etapa A)

| Comando / prueba | Resultado |
|---|---|
| `npm run typecheck` | OK |
| `npm run test` (catálogo, esquema, repository) | OK |
| `npm run lint` | OK |
| `npm run build` | OK |
| `GET /landing` + assets `/landing/_next/...` | OK |
| `GET /landing?modelo=speed-400` | preselecciona Speed 400 |
| `POST /landing/api/leads` sin storage (prod) | 503 `STORAGE_NOT_CONFIGURED` |
| `POST` con `DEMO_MODE=true` en development | 200 `mode: demo` sin persistir PII |
| E2E navegador / WCAG audit formal | Pendiente (no ejecutado) |
| Credenciales Supabase / Vercel | Pendiente (etapa B+) |
