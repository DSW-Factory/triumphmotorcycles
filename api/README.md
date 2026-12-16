# Triumph API (NestJS)

API independiente para el formulario público, administración y persistencia en PostgreSQL.

## Arquitectura

- **NestJS 11** + **Prisma** + **PostgreSQL**
- Autenticación admin por cookie HttpOnly (`triumph_admin_session`) y sesiones en BD
- Formulario: borrador editable (`form_drafts`) + publicaciones versionadas (`form_publications`)
- Leads: `lead_submissions` + `lead_answers` con snapshots históricos
- OpenAPI en `/docs` cuando la API está en ejecución

El frontend Next.js (`app-web/`) **no** se conecta a PostgreSQL. Usa `API_BASE_URL` / `NEXT_PUBLIC_API_BASE_URL`.

## Requisitos

- Node.js 22.x
- PostgreSQL 14+ (instancia EasyPanel u otra red privada)

## Instalación local

```bash
cd api
npm ci
cp .env.example .env
# Editar DATABASE_URL y secretos locales (sin commitear .env)
npx prisma migrate deploy
npm run seed:form
npm run bootstrap   # requiere ADMIN_BOOTSTRAP_EMAIL y ADMIN_BOOTSTRAP_PASSWORD
npm run start:dev
```

La API escucha en `http://localhost:3001` por defecto.

## Variables de entorno

Ver `.env.example`. En EasyPanel configurar al menos:

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Host **interno** del servicio PostgreSQL |
| `SESSION_SECRET` | Reservado para futuras firmas (sesiones usan token aleatorio en BD) |
| `FRONTEND_URL` | URL del frontend Vercel (referencia operativa) |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma (sin `*` en producción) |
| `PORT` | Puerto HTTP (p. ej. `3001`) |

Bootstrap del primer admin (idempotente):

```bash
ADMIN_BOOTSTRAP_EMAIL=admin@example.com \
ADMIN_BOOTSTRAP_PASSWORD='...' \
ADMIN_BOOTSTRAP_NAME='Nombre' \
npm run bootstrap
```

## Migraciones

```bash
npx prisma migrate deploy   # producción / EasyPanel
npx prisma migrate dev      # desarrollo
```

No ejecutar migraciones contra producción desde este repositorio sin coordinación.

## Datos iniciales del formulario

`npm run seed:form` carga el borrador con los 7 campos actuales y opciones de modelos/concesionarios desde `app-web/src/content/catalog.json`. Si no hay publicación activa, crea la **versión 1** publicada.

## Pruebas

```bash
npm test
npm run build
```

Las pruebas actuales cubren validación de leads (unitarias). Integración con PostgreSQL requiere `DATABASE_URL` de test aislada.

## Docker / EasyPanel

```bash
docker build -t triumph-api .
docker run --env-file .env -p 3001:3001 triumph-api
```

El contenedor ejecuta `prisma migrate deploy` al iniciar y luego `node dist/main.js`.

Health check: `GET /health`

## Endpoints principales

| Área | Rutas |
|---|---|
| Público | `GET /api/public/form`, `POST /api/leads` |
| Auth | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me` |
| Dashboard | `GET /api/admin/dashboard/metrics`, `GET /api/admin/dashboard/recent-submissions` |
| Formulario | `GET/PUT /api/admin/form/draft`, `POST /api/admin/form/publish`, `GET /api/admin/form/publications`, `POST /api/admin/form/fields`, … |
| Leads | `GET /api/admin/leads`, `GET /api/admin/leads/:id` |
| Auditoría | `GET /api/admin/audit-logs` |

Detalle en Swagger `/docs`.