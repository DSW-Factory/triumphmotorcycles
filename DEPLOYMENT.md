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
4. Dominio HTTPS para la API (p. ej. `https://api.tudominio.internal` o subdominio público solo para API)
5. Verificar `GET https://<api>/health`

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