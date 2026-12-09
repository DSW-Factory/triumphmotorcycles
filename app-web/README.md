# app-web — Landing Triumph Argentina (Etapa 1)

Landing comercial con catálogo de modelos, formulario de consulta **sin recepción real** y maqueta de agradecimiento. Next.js con App Router, TypeScript estricto y CSS Modules, publicada bajo el prefijo `/landing`.

> Versión de revisión. El envío de consultas todavía no está habilitado: `POST /landing/api/leads` siempre responde `503`.

## Versiones

| Herramienta | Versión | Motivo |
|---|---|---|
| Node.js | 22.x (LTS) | `engines.node` y `.nvmrc`. Next 16.5 requiere ≥ 20.9; Vitest 5 requiere ≥ 22.12. Vercel ofrece 22.x. |
| npm | 10.x | Gestor del repositorio; lockfile único `package-lock.json`. |
| next | 16.5.1 | Última estable (`latest`) en npm. |
| react / react-dom | 19.3.1 | Última estable; compatible con Next 16.5. |
| typescript | 6.0.3 | Última versión admitida por `eslint-config-next@16.5.1` (`<6.1.0`). |
| eslint | 9.39.5 | `eslint-config-next` y sus plugins (`react`, `import`, `jsx-a11y`) declaran soporte hasta ESLint 9. ESLint 10 solo instala forzando peers incompatibles. npm la marca como fuera de soporte: actualizar cuando los plugins admitan ESLint 10. |
| eslint-config-next | 16.5.1 | Misma versión que Next. |
| vitest | 5.1.2 | Pruebas unitarias. |

Dependencias de ejecución: solo `next`, `react` y `react-dom`. La validación del formulario es propia (sin librerías extra).

## Instalación reproducible

```bash
cd app-web
nvm use            # opcional: toma Node 22 desde .nvmrc
npm ci
```

No requiere variables de entorno ni credenciales en esta etapa. No hay `.env.example` porque no hay variables que configurar.

## Desarrollo

```bash
npm run dev
```

Abrir **http://localhost:3000/landing**. La raíz `http://localhost:3000/` responde 404 a propósito: la aplicación vive solo bajo `/landing`.

## Versión compilada

```bash
npm run build
npm run start      # http://localhost:3000/landing
```

## Comprobaciones

```bash
npm run typecheck  # next typegen && tsc --noEmit
npm run lint       # eslint, falla con cualquier advertencia
npm run test       # vitest
npm run build
```

## Rutas

| URL pública | Archivo | Comportamiento |
|---|---|---|
| `/landing` | `src/app/page.tsx` | Landing |
| `/landing/gracias` | `src/app/gracias/page.tsx` | Maqueta de agradecimiento, `noindex`. No confirma ninguna consulta. |
| `/landing/api/leads` | `src/app/api/leads/route.ts` | `POST` → `503 LEADS_NOT_ENABLED`. No lee, guarda ni registra el cuerpo. Otros métodos → `405`. |

`basePath: "/landing"` está en `next.config.ts` y toma el valor de `src/config/site.ts`. No existe `src/app/landing`. Next.js prefija `<Link>` y `/_next/...`; para `fetch` y `src` de imágenes con ruta de texto se usa `withBasePath()`, que rechaza rutas que ya incluyan `/landing`.

Toda la landing se marca `noindex` mientras sea una versión de revisión (`src/app/layout.tsx`).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| **Catálogo operativo** (modelos y concesionarios) | `src/content/catalog.json` — única fuente que leen tarjetas y desplegables |
| Lectura y validación del catálogo | `src/lib/catalog.ts` |
| Textos de campaña (hero, modelos, formulario, gracias, pie, avisos de revisión) | `src/content/campaign.ts` |
| Reglas del formulario | `src/lib/lead/validation.ts` |
| Contrato del endpoint y envío desde el navegador | `src/lib/lead/contract.ts`, `src/lib/lead/submit.ts` |
| Tokens de diseño y estilos base | `src/styles/tokens.css`, `src/app/globals.css` |
| Componentes | `src/components/` (cada uno con su `.module.css`) |
| Recursos estáticos | `public/` (vacío: no hay logo ni fotografías aprobadas) |

### Catálogo

- El orden de presentación es el orden del archivo. Los IDs son estables y no dependen de la posición.
- IDs de modelos conservados del catálogo suministrado (`data/catalogo-inicial.json`).
- Concesionarios: se conservaron los IDs existentes que coinciden con el brief (`triumph-leloir`, `triumph-rosario`, `triumph-cordoba`, `triumph-tucuman`, `triumph-mendoza`, `triumph-catamarca`, `triumph-chaco`) y se crearon `triumph-martinez`, `triumph-pilar` y `triumph-puerto-madero`.
- `active: false` oculta un elemento sin borrar su ID.
- `image: null` muestra el espacio reservado. Para cargar una foto aprobada: copiarla a `public/` y completar `{ "src": "/modelos/archivo.jpg", "alt": "...", "width": 1600, "height": 1000 }`.
- `data/catalogo-inicial.json` en la raíz del repositorio queda como **referencia histórica**: la app no lo lee y su lista de concesionarios no coincide con el brief vigente.

### Logo

`campaign.brand.logo` es `null` porque el repositorio no contiene logos oficiales (`brand/logos/` solo tiene `.gitkeep`). Mientras tanto se muestra el nombre en texto plano con la etiqueta "Logo oficial pendiente"; no se redibuja ni se imita el logotipo. Al recibir la variante negativa en formato web verificado (SVG o PNG), copiarla a `public/brand/` y completar `logo` con `src`, `width` y `height`.

## Reglas provisionales del formulario (pendientes de aprobación)

- Nombre, Apellido, Teléfono, Mail, Modelo de interés y Elegir concesionario: obligatorios.
- Mensaje: opcional, máximo 2000 caracteres.
- Sin modelo ni concesionario preseleccionado.
- Nombres: letras Unicode (tildes, ñ, diéresis), espacios, apóstrofes (`'` y `’`), guiones y puntos; hasta 100 caracteres.
- Teléfono: sin máscara; dígitos con espacios, guiones, paréntesis, puntos o barra; `+` solo al inicio; entre 8 y 15 dígitos.
- Mail: validación sintáctica; no se verifica el buzón.
- Los datos viven solo en memoria de la página: no se usa `localStorage`, `sessionStorage` ni cookies.

## Vercel (configuración prevista, no aplicada desde este repositorio)

| Campo | Valor |
|---|---|
| Framework Preset | Next.js |
| Root Directory | `app-web` |
| Install Command | automático (Vercel detecta npm por `package-lock.json`) |
| Build Command | `npm run build` |
| Output Directory | automático para Next.js |
| Node.js | 22.x (tomado de `engines.node`) |
| Variables de entorno | ninguna en esta etapa |

En Vercel la landing queda en `https://<preview>.vercel.app/landing`. La publicación bajo `www.triumphmotorcycles.com.ar/landing` requiere que el proveedor del sitio corporativo enrute `/landing/*` a Vercel; está pendiente y fuera de esta etapa.

## Materiales pendientes

- Logos oficiales en formato web (variante negativa para fondo negro) y validación de marca.
- Fotografía oficial de campaña (hero) y una por modelo, a color, desde DAM o entrega del cliente.
- Tipografía DIN con licencia web (hoy Arial del sistema).
- Aviso de privacidad y enlaces legales aprobados.
- Aprobación comercial de textos y de las reglas del formulario.
- Recepción real de consultas, destinatarios y redirección a `/gracias` (etapas posteriores).
