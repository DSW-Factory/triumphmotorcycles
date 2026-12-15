# Landing orientada al formulario (rediseño)

## Estructura publicada

1. Header compacto (`SiteHeader`) — solo logo.
2. Formulario inmediato (`LeadForm` + `LeadExperience`).
3. Footer legal mínimo (`SiteFooter`).

Se eliminaron del flujo la portada interactiva, el catálogo en tarjetas y la navegación a secciones.

## Datos

| Recurso | Archivo |
|---|---|
| Modelos y concesionarios | `src/content/catalog.json` |
| Textos de campaña y privacidad | `src/content/campaign.ts` |
| Fondo del formulario | `src/config/formBackground.ts` + imágenes en `public/images/` |

Campos opcionales en concesionarios: `province`, `city`, `salesforceId`. En modelos: `salesforceId`.

## Integración Salesforce (pendiente)

| Capa | Archivo | Rol |
|---|---|---|
| Payload estable | `src/lib/lead/payload.ts` | `buildLeadPayload()` une formulario + catálogo |
| Despacho | `src/lib/lead/integration.ts` | `dispatchLead()` — hoy devuelve `INTEGRATION_NOT_CONFIGURED` |
| Cliente | `src/lib/lead/submit.ts` | `POST /api/leads` |
| Servidor | `src/app/api/leads/route.ts` | Hoy `503`; al habilitar: validar, `buildLeadPayload`, `dispatchLead`, persistencia |

Variables y credenciales **solo** en el servidor (Vercel / entorno Triumph). No exponer en el frontend.

## Publicación en `www.triumphmotorcycles.com.ar`

- Ruta prevista: `/contacto` (`src/app/contacto/page.tsx`, misma UI que `/`).
- Configuración: `src/config/deployment.ts` y `NEXT_PUBLIC_CANONICAL_URL` cuando la URL final esté confirmada.
- El equipo del sitio corporativo debe enrutar `/contacto` (y `/_next`, `/api/leads` si aplica) al deployment de esta app o integrar el artefacto en su plataforma. No basta con cambiar DNS del dominio raíz.
- Redirecciones históricas `/landing` → `/` siguen en `next.config.ts`.