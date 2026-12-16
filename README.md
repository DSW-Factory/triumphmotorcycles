# Triumph Argentina — landing de campaña

Kit de especificación e implementación para una landing comercial bajo `www.triumphmotorcycles.com.ar/landing`.

## Contenido del kit

| Ruta | Uso |
|---|---|
| `docs/` | Especificación, prompt de implementación, aceptación, registro de la etapa 1 |
| `data/catalogo-inicial.json` | Catálogo inicial suministrado (referencia histórica; la app no lo lee) |
| `brand/` | Reglas de marca; assets oficiales pendientes |
| `prototype/` | Referencia UX no productiva |
| `app-web/` | Aplicación Next.js (landing + panel `/admin`) |
| `api/` | API NestJS + Prisma (PostgreSQL, EasyPanel) |
| `DEPLOYMENT.md` | Guía de despliegue API + Vercel |

## Estado

**Etapa 1** (base técnica, diseño responsive, catálogo, formulario sin recepción real y maqueta de agradecimiento) vive en `app-web/`. Ver `docs/etapa-1-reinicio.md`.

El catálogo operativo de la aplicación es `app-web/src/content/catalog.json` (7 modelos y 10 concesionarios del brief vigente).

## App web

```bash
cd app-web
npm ci
npm run dev          # http://localhost:3000/
npm run typecheck
npm run lint
npm run test
npm run build && npm run start
```

No requiere variables de entorno. Ver `app-web/README.md`.
