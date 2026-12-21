# Despliegue Triumph — PostgreSQL (EasyPanel), API (EasyPanel), Frontend (Vercel)

Este documento describe los pasos **manuales** posteriores al merge del código. No ejecutar en producción sin credenciales y ventanas acordadas.

## 1. PostgreSQL en EasyPanel

1. Crear servicio PostgreSQL en la red interna de EasyPanel.
2. Anotar hostname interno, puerto, base, usuario y contraseña.
3. **No** publicar PostgreSQL a Internet.
4. Construir `DATABASE_URL`, por ejemplo:  
   `postgresql://USER:PASSWORD@INTERNAL_HOST:5432/DBNAME?schema=public`

## 2. API en EasyPanel

1. Crear aplicación desde el repositorio, **Root Directory**: `api/`
2. Usar el `Dockerfile` incluido o build Nest (`npm run build`) + `node dist/main.js`
3. Variables de entorno (ver `api/.env.example`):
   - `NODE_ENV=production`
   - `PORT=3001`
   - `DATABASE_URL` (hostname interno)
   - `CORS_ORIGINS=https://tu-preview.vercel.app,https://www.triumphmotorcycles.com.ar` (ajustar)
   - `FRONTEND_URL` (URL canónica del frontend)
   - `FORM_MEDIA_DIR=/data/form-media` (ver §2.2 si el panel sube imágenes/videos al formulario)
4. Dominio HTTPS para la API (p. ej. `https://api.tudominio.internal` o subdominio público solo para API)
5. Verificar `GET https://<api>/health`

### 2.2 Multimedia del formulario (`FORM_MEDIA_DIR`)

Los archivos subidos desde `/admin/form` (video/imagen lateral) se guardan en disco en la API, **no** en Vercel. Sin volumen persistente, un redeploy borra los archivos y las URLs `/api/public/form-media/...` dejarán de funcionar.

| Concepto | Valor recomendado |
|--------|-------------------|
| Variable de entorno | `FORM_MEDIA_DIR=/data/form-media` |
| Ruta **dentro del contenedor** | `/data/form-media` |
| Volumen EasyPanel | Montar volumen persistente en `/data/form-media` |
| Default si omitís la variable | `data/form-media` relativo al `cwd` del proceso (efímero en contenedor) |

**Pasos en EasyPanel**

1. En el servicio API → **Volumes** → agregar volumen persistente.
2. **Mount path** (en el contenedor): `/data/form-media`.
3. En **Environment**, definir `FORM_MEDIA_DIR=/data/form-media`.
4. Redeploy/restart del servicio API.

**Verificación tras reinicio o redeploy**

1. Subir una imagen y un video desde `/admin/form`, publicar cambios.
2. Anotar las URLs devueltas (p. ej. `https://<api-host>/api/public/form-media/<uuid>.webp`).
3. Reiniciar el contenedor de la API o redeploy sin tocar el volumen.
4. `curl -I "https://<api-host>/api/public/form-media/<archivo>"` debe responder **200**, `Content-Type` acorde (image/webp, video/mp4, etc.) y `Cross-Origin-Resource-Policy: cross-origin` (el frontend Vercel carga esos archivos desde otro origen; con `same-origin` el navegador devuelve `ERR_BLOCKED_BY_RESPONSE.NotSameOrigin`).

Las rutas estáticas del frontend (`/video/…`, `/images/form-split-…`) siguen sirviéndose desde Vercel y no usan este volumen.

## 3. Migraciones iniciales

**No** configurar migraciones automáticas en el `CMD` de cada réplica (riesgo de carreras al escalar). Usar un **job one-shot** en EasyPanel:

```bash
npx prisma migrate deploy
npm run seed:form
```

El `Dockerfile` arranca solo `node dist/main.js`. `RUN_MIGRATIONS=false` en `.env.example`.

## 4. Primer administrador

Job seguro con secretos de EasyPanel (no commitear):

```bash
ADMIN_BOOTSTRAP_EMAIL=... \
ADMIN_BOOTSTRAP_PASSWORD=... \
ADMIN_BOOTSTRAP_NAME=... \
npm run bootstrap
```

## 5. Vercel (frontend)

1. Root Directory: `app-web/`
2. Variables:
   - `API_BASE_URL=https://<api-host>` (servidor Next, proxy `/api/leads` y fetch RSC)
   - `NEXT_PUBLIC_API_BASE_URL=https://<api-host>` (panel `/admin` en el navegador, cookies cross-site)
3. Redeploy sin exponer credenciales de PostgreSQL en Vercel.
4. (Opcional) Misma `REVALIDATE_FORM_SECRET` en API y Vercel + `FRONTEND_REVALIDATE_URL=https://<vercel>/api/revalidate/form` en la API: tras `POST /api/admin/form/publish` la API puede purgar la caché del fetch del formulario en Next. El panel `/admin/form` también llama a una server action al publicar; no hace falta redeploy en Vercel por cada publicación.

## 5.1 Variables de URL de la API (importante)

`NEXT_PUBLIC_API_BASE_URL` y `API_BASE_URL` deben ser el **host raíz** de la API NestJS, **sin** sufijo `/api`:

- Correcto: `https://triumph-triumph-api.example.easypanel.host`
- Incorrecto: `https://…/api` (el frontend ya llama rutas como `/api/admin/form/draft` y terminaría en `/api/api/...` → 404 de enrutamiento)

Tras mergear cambios en `api/`, **reconstruir y redesplegar** el servicio en EasyPanel (un merge en GitHub no actualiza la imagen en ejecución).

Verificar versión desplegada:

```bash
curl -sS https://<api-host>/health
```

Respuesta esperada (build reciente): `"build": { "formDraftBootstrap": true, "commit": "…" }`.

Si `GET /api/admin/form/draft` devuelve **401** sin cookie, la ruta existe. **404** con cuerpo `DRAFT_NOT_FOUND` suele ser API antigua (sin inicialización de borrador). **404** con `Cannot GET /api/...` es enrutamiento o URL mal formada.

En EasyPanel, pasar build-arg `GIT_COMMIT` al `docker build` (opcional) para ver el commit en `/health`.

## 6. Verificación de conectividad

1. `GET https://<api>/api/public/form` → JSON con formulario publicado
2. Abrir landing Vercel → formulario dinámico (si API configurada)
3. `POST` formulario de prueba → 200 y registro en `lead_submissions`
4. `/admin/login` → login → dashboard con métricas
5. CORS: solo orígenes Vercel/corporativos listados en `CORS_ORIGINS`

## 7. Cookies y CSRF entre orígenes

- Login admin: el navegador llama a la API con `credentials: 'include'`
- La API debe enviar `Set-Cookie` con `Secure` y `SameSite=None` en producción cross-site
- Ambos lados HTTPS obligatorios
- Tras el login, el panel envía `X-CSRF-Token` (mismo valor que la cookie `triumph_csrf`) en `PUT`/`POST`/`DELETE` admin

## 8. Pendiente operativo

- Publicar formulario v1 si `seed:form` no se ejecutó en deploy
- Definir backup PostgreSQL en EasyPanel
- Rate limiting y monitoreo en API
- Ajustar consentimiento legal (`consentRequired`) con Triumph Legal