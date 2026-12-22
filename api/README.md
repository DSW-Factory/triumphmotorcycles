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
npm run test:integration:docker   # PostgreSQL aislado vía docker-compose.test.yml
```

Las pruebas unitarias cubren validación de leads. Las de integración (`test/integration/`) requieren `INTEGRATION_DATABASE_URL` (ver `test:integration:docker`). No usar credenciales de producción.

### CSRF (admin)

Operaciones mutantes con cookie de sesión exigen doble envío: cookie `triumph_csrf` + header `X-CSRF-Token` con el mismo valor (se establece en el login). Login y lecturas `GET` quedan exentas.

## Docker / EasyPanel

`nest build` (vía `tsconfig.build.json`) emite el punto de entrada en `dist/main.js`. Si `tsconfig.json` incluye carpetas fuera de `src/` sin `rootDir`, TypeScript anida la salida en `dist/src/main.js` y el contenedor falla al arrancar.

```bash
docker build -t triumph-api .
docker run --rm --entrypoint sh triumph-api -c 'test -f dist/main.js && echo dist/main.js OK'
docker run --env-file .env -p 3001:3001 triumph-api
```

El contenedor **no** ejecuta migraciones al arrancar (`RUN_MIGRATIONS=false` por defecto). Correr `npx prisma migrate deploy` en un job one-shot antes o después del despliegue, no en cada réplica concurrente.

Health check: `GET /health`

## Endpoints principales

| Área | Rutas |
|---|---|
| Público | `GET /api/public/form`, `POST /api/leads` |
| Auth | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me` |
| Dashboard | `GET /api/admin/dashboard/metrics`, `GET /api/admin/dashboard/recent-submissions` |
| Formulario | `GET /api/admin/form/draft`, `POST /api/admin/form/draft/save`, `POST /api/admin/form/publish` (payload completo o vacío legacy), `POST /api/admin/form/media`, … |
| Leads | `GET /api/admin/leads`, `GET /api/admin/leads/export`, `GET /api/admin/leads/:id` |
| Auditoría | `GET /api/admin/audit-logs` |

### Borrador vs publicación (formulario admin)

| Ruta | Uso actual | Efecto |
|------|------------|--------|
| `GET /api/admin/form/draft` | Panel `/admin/form` | Lee borrador |
| `PUT /api/admin/form/draft` | Tests de integración; **no** usa el panel React | Actualiza meta del borrador; **no publica** |
| `POST /api/admin/form/fields` | Tests de integración; **no** usa el panel | Upsert campo en borrador; **no publica** |
| `DELETE /api/admin/form/fields/:id` | Tests de integración; **no** usa el panel | Elimina del borrador; **no publica** |
| `PUT /api/admin/form/fields/reorder` | **No** usa el panel | Reordena borrador; **no publica** |
| `POST /api/admin/form/draft/save` | Panel **Guardar borrador** | Sincroniza meta, multimedia y campos en borrador; **no** publica |
| `POST /api/admin/form/publish` | Panel **Publicar cambios** o integración (body vacío) | Guarda borrador y cambia la publicación activa |

El panel sube multimedia pendiente y sincroniza el borrador con `POST /api/admin/form/draft/save` o publica con `POST /api/admin/form/publish` (mismo payload `fields[]`). Las rutas `PUT/POST/DELETE` legacy solo mutan partes del borrador y no sustituyen ese flujo.

Detalle en Swagger `/docs`.