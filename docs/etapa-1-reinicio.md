# Etapa 1 — reinicio de la landing (registro)

## 1. Resumen de lo implementado

Se reconstruyó `app-web/` como una aplicación Next.js nueva para la etapa 1:

- Base técnica: Next.js 16.5.1 (App Router), React 19.3.1, TypeScript 6.0.3 estricto, CSS Modules con tokens globales, `basePath: "/landing"`, Node 22.x, npm con lockfile único. Sin variables de entorno, sin fuentes descargadas y sin imports fuera de `app-web/`.
- Landing en `/landing`: aviso de revisión, encabezado con identificador de marca provisional y botón "Consultar", hero con el texto provisional del brief y CTA "Quiero recibir información", siete tarjetas de modelos con espacio reservado para fotografía y botón "Consultar este modelo", formulario y pie con la documentación legal identificada como pendiente.
- Selección desde tarjetas: completa "Modelo de interés", desplaza hasta el formulario, mueve el foco al primer campo vacío y anuncia la selección a lectores de pantalla. No envía nada.
- Formulario: siete campos con etiquetas visibles, `autocomplete`, tipos `tel`/`email`, validación propia (Unicode, apóstrofes, compuestos, teléfono sin máscara), errores junto a cada campo y resumen enfocable con enlaces a los campos, contador de 2000 caracteres. Ningún modelo ni concesionario preseleccionado.
- Envío: aviso visible "Versión de revisión. El envío de consultas todavía no está habilitado. No ingreses datos personales reales.". Estado "Enviando…", bloqueo de solicitudes repetidas, error controlado con foco, datos conservados en memoria y sin redirección.
- `POST /landing/api/leads`: siempre `503` con `{ ok: false, code: "LEADS_NOT_ENABLED", message }` y `Cache-Control: no-store`. No lee, guarda ni registra el cuerpo.
- `/landing/gracias`: maqueta con "RECIBIMOS TU CONSULTA." identificada como tal, `noindex`, sin parámetros ni registro.
- Contenido separado de los componentes: catálogo en `app-web/src/content/catalog.json` y textos en `app-web/src/content/campaign.ts`.
- Pruebas unitarias (Vitest) de catálogo, validación, endpoint, envío desde el cliente y prefijo `/landing`.

Se eliminaron del intento anterior: el modo demo con éxito simulado, el checkbox de privacidad con texto no aprobado, la lectura de `?modelo=`, la copia del catálogo con concesionarios que no coinciden con el brief y las dependencias `zod` y `libphonenumber-js`.

## 2. Rama y commit de partida

| Dato | Valor |
|---|---|
| Rama de trabajo | `cursor/rebuild-etapa-1-1efa` |
| Base | `main` |
| Commit de partida | `fcd1a5f705da5c912c2ee3d0740049f3acf68ab9` (`Merge pull request #2 …`, `origin/main` al iniciar) |
| Estado inicial | Árbol limpio, sin cambios no confirmados de terceros |

El brief proponía `rebuild/etapa-1`; el flujo del agente exige ramas con el formato `cursor/<nombre>-1efa`, por eso se usó `cursor/rebuild-etapa-1-1efa`. Para comparar con el punto de partida: `git diff fcd1a5f -- app-web`. No se tocó `main`, no hubo `reset --hard`, `force-push` ni fusiones.

## 3. Archivos principales

Creados o reescritos en `app-web/`:

| Archivo | Rol |
|---|---|
| `package.json`, `package-lock.json`, `.nvmrc` | Versiones, scripts, Node 22.x |
| `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts` | Configuración |
| `src/config/site.ts` | `BASE_PATH`, `withBasePath()`, ID de la sección del formulario |
| `src/content/catalog.json` | Catálogo operativo (7 modelos, 10 concesionarios) |
| `src/content/campaign.ts` | Textos de campaña y referencias a logo y fotos (hoy `null`) |
| `src/lib/catalog.ts` | Lectura y validación del catálogo |
| `src/lib/lead/validation.ts` | Reglas del formulario |
| `src/lib/lead/contract.ts`, `src/lib/lead/submit.ts` | Contrato del endpoint y envío desde el navegador |
| `src/app/layout.tsx`, `src/app/globals.css`, `src/styles/tokens.css` | Layout, estilos base y tokens |
| `src/app/page.tsx` | `/landing` |
| `src/app/gracias/page.tsx` | `/landing/gracias` |
| `src/app/api/leads/route.ts` | `/landing/api/leads` |
| `src/components/*` | `ReviewBanner`, `SkipLink`, `SiteHeader`, `BrandMark`, `Hero`, `Media`, `ModelGrid`, `LeadExperience`, `LeadForm`, `SiteFooter` |
| `tests/*.test.ts` | Pruebas de catálogo, validación, endpoint y `basePath` |
| `README.md` | Instrucciones, versiones, Vercel y pendientes |

Eliminados de `app-web/`: `.env.example`, `data/catalogo-inicial.json`, `src/app/favicon.ico` (ícono genérico de Next, no de marca) y los componentes y librerías del intento anterior.

Modificados fuera de `app-web/`: `README.md` (instrucciones y fuente del catálogo), `AGENTS.md` (fuente operativa del catálogo y regla del endpoint) y este documento. `brand/`, `data/`, `prototype/` y los documentos `docs/01` a `docs/03` quedan intactos.

## 4. Comandos ejecutados y resultados reales

Entorno: Linux, Node v22.23.5, npm 10.9.9, Google Chrome del sistema con Playwright 1.65.2 instalado fuera del proyecto (`/tmp/e2e`).

| Comando (desde `app-web/`) | Resultado |
|---|---|
| `npm view next/react/typescript/eslint/... dist-tags` | Versiones estables verificadas en el registro: next 16.5.1, react 19.3.1, typescript 7.0.2 (`latest`, pero `eslint-config-next` admite `<6.1.0`, se usó 6.0.3), eslint 10.16.0 (`latest`, sin soporte en los plugins de `eslint-config-next`, se usó 9.39.5), vitest 5.1.2 |
| `npm install eslint@10.16.0` (prueba) | Instaló solo forzando peers (`ERESOLVE overriding peer dependency`); se revirtió a 9.39.5 |
| `rm -rf node_modules .next && npm ci` | OK, 383 paquetes. Aviso de npm: `eslint@9.39.5` fuera de soporte |
| `npm run typecheck` | OK (`next typegen` + `tsc --noEmit`, sin errores) |
| `npm run lint` | OK (0 errores, 0 advertencias; `--max-warnings=0`) |
| `npm run test` | OK: 4 archivos, 50 pruebas |
| `npm run build` | OK: `/` y `/gracias` estáticas, `/api/leads` dinámica |
| `npm run start -- -p 3000` + `curl` | `GET /landing` 200 · `GET /landing/gracias` 200 · `GET /` 404 · `GET /gracias` 404 · `GET /landing/landing` 404 · `GET /landing/api/leads` 405 · `POST /landing/api/leads` 503 · `POST /api/leads` 404 |
| Recursos del HTML | Todos bajo `/landing/_next/...`, 10 de 10 responden 200. Enlaces internos `/landing` y `#consulta` |
| Log del servidor tras `POST` con datos | Sin rastros del cuerpo (0 coincidencias de `email`/`example.com`) |
| `node /tmp/e2e/verify.mjs` (Chrome headless contra la versión compilada) | 50/50 comprobaciones aprobadas |

Comprobaciones en navegador incluidas en las 50:

- 320, 375, 768 y 1440 px en `/landing` y `/landing/gracias`: sin desplazamiento horizontal y sin errores de consola, hidratación ni recursos fallidos.
- Primera ejecución: un 404 a `http://localhost:3000/favicon.ico` (pedido automático del navegador fuera de `/landing`). Se resolvió declarando un ícono vacío en `layout.tsx`, sin inventar un favicon de marca.
- Teclado: el primer Tab muestra "Ir al formulario de consulta"; los seis primeros elementos tabulables tienen contorno de foco de 3 px.
- Desplegables con 7 y 10 opciones en el orden exacto; sin preselección.
- Tarjeta "Tracker 400": selecciona el modelo, el formulario queda visible, el foco pasa a "Nombre" y no se envía nada. En móvil (375 px, táctil) lo mismo con "Tiger 900 Desert Edition".
- Envío vacío: el resumen de errores recibe el foco y se marcan los cinco obligatorios vacíos. Teléfono `123` y mail `maria@` muestran errores junto al campo. `María José` / `O’Connor-Peña` se aceptan.
- Envío válido con datos ficticios (endpoint demorado 1,5 s para observarlo): se ve "Enviando…", tres clics generan una sola solicitud, aparece el error controlado con foco, la URL sigue en `/landing`, los siete valores se conservan y no hay `localStorage`, `sessionStorage` ni cookies. El único mensaje de consola es el 503 esperado.
- `/landing/gracias`: aviso de maqueta, título, `noindex, nofollow`, "Volver a la landing" apunta a `/landing` y "Consultar" a `/landing#consulta` (sin prefijo duplicado).

Evidencia (artefactos del agente, no versionados): video `etapa1-recorrido-seleccion-validacion-error-envio.webm`, capturas `etapa1-landing-{320,375,768,1440}.png`, `etapa1-gracias-{375,1440}.png`, `etapa1-validacion-375.png`, `etapa1-error-envio-1440.png`, log `etapa1-verificacion-navegador.log` y el script `etapa1-verify.mjs`.

## 5. Pruebas pendientes y bloqueos

- **Logos oficiales:** el repositorio no los contiene (`brand/logos/` solo tiene `.gitkeep`). El encabezado y el pie muestran "Triumph" en texto plano con la etiqueta "Logo oficial pendiente". No se pudo verificar la carga de logos bajo `/landing` porque no existen; sí se verificaron los recursos de `/_next` y la función `withBasePath()` que usarán logo e imágenes.
- **Manual de marca:** no hay PDF en el repositorio. Las reglas aplicadas salen de `brand/LEER-ANTES-DE-USAR.md` y `docs/01_especificacion.md`, que transcriben la paleta y la regla tipográfica. No se leyó el manual original.
- **Fotografías oficiales:** no disponibles; hero y tarjetas muestran espacios reservados identificados.
- **Textos legales y aviso de privacidad:** pendientes; el pie lo indica sin publicar enlaces.
- **Pruebas con lectores de pantalla reales (NVDA, VoiceOver) y auditoría WCAG formal:** no ejecutadas. Solo se verificaron foco, orden de tabulación, etiquetas y atributos ARIA de forma automatizada.
- **Navegadores distintos de Chrome y dispositivos físicos:** no probados (Safari iOS, Firefox, Android real).
- **Rendimiento (Core Web Vitals):** no medido.
- **Despliegue en Vercel y proxy `/landing` del dominio corporativo:** fuera de alcance; no se ejecutaron despliegues.
- **ESLint 9.39.5** figura como fuera de soporte en npm; migrar a ESLint 10 cuando `eslint-config-next` y sus plugins lo admitan.
- Las pruebas de navegador viven fuera del proyecto para no sumar dependencias; automatizarlas en CI queda para la etapa D.

## 6. Pasos para revisar la landing

```bash
git fetch origin cursor/rebuild-etapa-1-1efa
git checkout cursor/rebuild-etapa-1-1efa
cd app-web
npm ci
npm run build
npm run start
```

Abrir http://localhost:3000/landing y revisar:

1. Encabezado, hero y botón "Quiero recibir información", que lleva al formulario.
2. "Consultar este modelo" en cualquier tarjeta: el modelo queda elegido en el formulario y el foco en el primer campo vacío.
3. "Enviar consulta" con el formulario vacío: resumen de errores y errores por campo.
4. Completar con datos ficticios y enviar: aparece "No pudimos enviar tu consulta…", los datos quedan escritos y no hay redirección.
5. Abrir http://localhost:3000/landing/gracias: maqueta identificada como tal.
6. Repetir en anchos de 320 a 1440 px y recorrer la página solo con el teclado.

Para desarrollo con recarga en caliente: `npm run dev` y la misma dirección.
