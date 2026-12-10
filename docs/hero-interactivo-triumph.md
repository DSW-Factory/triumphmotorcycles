# Hero interactivo — Showroom Triumph

Evolución de la portada de `app-web`: el banner estático pasa a ser un **explorador de modelos** que conecta directamente con el formulario de consulta. El resto de la landing (grilla de modelos, formulario, gracias, rutas, catálogo, validaciones y endpoint de leads) no cambia de comportamiento.

Rama: `cursor/hero-showroom-1efa`, creada desde `main` (que ya incluye el despliegue en la raíz y la Etapa 1). Incorpora los exports PNG oficiales del lockup y del badge que estaban en el PR #8 y todavía no habían llegado a `main`.

## Concepto implementado

**Showroom interactivo.** El visitante no mira un banner: recorre los siete modelos desde la portada y, cuando uno le interesa, pasa a consultarlo con un clic.

| Zona | Escritorio (≥ 960 px) | Móvil |
|---|---|---|
| Encabezado | Sin cambios: logo oficial estable, sin animación | Igual |
| Titular | Columna izquierda, fijo al cambiar de modelo | Primero |
| Escenario | Columna derecha, 16:10, protagonista | Debajo del titular, 3:2 (16:9 en tablet) |
| Nombre del modelo | Debajo del escenario, como dato editorial | Debajo del escenario |
| Selector | Franja inferior a todo el ancho, siete columnas | Fila con desplazamiento horizontal propio y flechas |
| CTA | Bajo el titular | Al final |

Textos propuestos, **pendientes de aprobación comercial** (en `src/content/campaign.ts`):

- Titular: **ELEGÍ TU PRÓXIMA TRIUMPH.**
- Apoyo: **Explorá los modelos y conectá con el concesionario de tu preferencia.**
- CTA principal: **CONSULTAR ESTE MODELO**
- Acción secundaria: **VER TODOS LOS MODELOS**

Para no repetir casi el mismo titular dos veces, la sección de la grilla pasó de "ELEGÍ TU TRIUMPH." a **"TODOS LOS MODELOS."** (también pendiente de aprobación).

## Explorador de modelos

- **Fuente única:** el selector se alimenta de `getActiveModels()` (el mismo catálogo operativo de las tarjetas y del formulario). No hay una segunda lista escrita a mano. El indicador `01 / 07` se calcula desde el catálogo (`formatPosition` en `src/lib/showroom.ts`).
- **Dos estados separados:**
  - *Modelo en exploración*: vive en `HeroShowroom` y solo cambia lo que muestra la portada.
  - *Modelo de la consulta*: sigue siendo `values.modelId` de `LeadExperience`.
  - Mostrar el primer modelo al cargar **no** completa el formulario. Explorar **no** pisa una selección hecha antes en el formulario.
- **Consultar este modelo** reutiliza `handleModelPick` (el mismo flujo que las tarjetas): selecciona el modelo en el formulario, desplaza hasta la sección y enfoca el primer campo vacío. El margen de `scroll-padding-top` evita que el encabezado fijo lo tape. **No envía** la consulta. El enlace apunta a `#consulta`, así que sin JavaScript igual lleva al formulario.
- **Ver todos los modelos** es un enlace a `#modelos`.
- **Sin rotación automática.** El visitante controla todos los cambios.

### Patrón accesible elegido

Grupo de botones conmutables (`role="group"` + `aria-pressed`), con flechas **Modelo anterior / Modelo siguiente** (recorrido circular). No se usan roles de pestañas porque el patrón de pestañas exige un comportamiento con flechas y paneles que acá no corresponde. Cada opción es un botón alcanzable con Tab y activable con Enter o Espacio. Una región `aria-live="polite"` anuncia "Tracker 400. Modelo 4 de 7.". El CTA incluye el nombre del modelo en texto oculto para lectores de pantalla ("Consultar este modelo: Tracker 400").

En escritorio el orden de tabulación es titular → escenario → selector → CTA: primero se explora y después se consulta. Visualmente el CTA queda bajo el titular, en la columna izquierda.

## Recursos utilizados y pendientes

| Recurso | Estado |
|---|---|
| Lockup blanco oficial (`public/brand/triumph-lockup-white.png`) | En uso en el encabezado, sin cambios |
| Badge oficial (`public/brand/triumph-badge-icon.png`) | Favicon |
| Fotografías de los 7 modelos | **Pendientes.** En `catalog.json` todas tienen `image: null` y el repositorio no incluye fotos autorizadas |
| Recortes con fondo transparente | **Pendientes.** No existen |

Como no hay fotografías, cada modelo muestra un **estado editorial**: su nombre grande en contorno sobre la línea de "piso" del escenario, el numeral de posición de fondo y la etiqueta **"Fotografía oficial pendiente · Versión de revisión"**. No se muestra ninguna moto como sustituta de otra, no se descargó material del sitio oficial y no se usan hotlinks.

**Cuando lleguen las fotos:** se cargan en `public/` y se completa `image` en `catalog.json` (`src`, `alt`, `width`, `height`). El escenario las muestra con `object-fit: contain`, para respetar el encuadre, y la grilla de tarjetas las toma automáticamente.

## Decisiones de motion

Librería: **`motion` 15.0.2** (`motion/react`). No había otra librería de animación. No se agregaron Framer Motion, GSAP ni Three.js.

| Movimiento | Implementación | Valores |
|---|---|---|
| A. Entrada | **CSS** (`@keyframes`), no espera a JavaScript | Solo detalles secundarios: etiqueta superior, numeral de fondo, línea del selector, rótulo "Modelo en exploración" e indicador. Todo termina antes de ~820 ms. Titular, escenario y CTA se ven y se usan desde el primer render |
| B. Cambio de modelo | `AnimatePresence` + variantes con dirección (`custom`) | Escenario: fundido + 28 px horizontales en el sentido del cambio, 420 ms, `cubic-bezier(0.22, 1, 0.36, 1)`. Nombre: fundido + 10 px verticales, 340 ms. Numeral: fundido, 360 ms. Indicador activo: línea roja con `scaleX` en CSS, 320 ms |
| C. Parallax | `useMotionValue` + `useSpring` + `useTransform` (sin render de React por evento) | Fondo hasta 11 px, escenario hasta 5 px. Titular, botones, selector y logo quedan fijos |
| D. Microinteracciones | CSS | Contraste en hover/foco, flecha que se desplaza 3–4 px, acento rojo en la opción activa. El área clickeable no cambia y el foco tiene la misma respuesta que el hover |

Criterios:

- Se animan solo `transform` y `opacity`.
- `LazyMotion` + `domAnimation` con componentes `m.*` en modo `strict`, para cargar solo las funcionalidades necesarias. Se probó cargar `domAnimation` de forma diferida: el total transferido subió (194,1 KB contra 188,5 KB), así que se descartó.
- **Gana la última elección:** cada cambio tiene un número de pedido y solo el último puede actualizar el escenario. Si los cambios llegan con menos de 260 ms de diferencia, se reinicia `AnimatePresence` para no acumular capas saliendo.
- El nombre y la imagen cambian en el mismo render, así que siempre corresponden. Si la imagen siguiente todavía está cargando, se mantienen la imagen y el nombre anteriores, aparece "Cargando Tracker 400…" y `aria-busy`. Nunca queda un cuadro vacío.
- Ante un error de carga se muestra el estado editorial con "No pudimos cargar la imagen".
- **Parallax solo cuando hay capas reales:** se activa con puntero fino y hover, sin movimiento reducido, con el escenario visible (`IntersectionObserver`) y **solo sobre los estados editoriales**, que tienen capas propias. Sobre una fotografía opaca se desactiva, porque moverla dejaría ver el borde. Al salir del área vuelve a reposo con un resorte.
- Sin rotación automática, animaciones infinitas, sonido, cursores personalizados ni scroll secuestrado.

### Carga de imágenes

- Solo la imagen del modelo inicial se pide al cargar, con `preload` de `next/image`.
- La siguiente se anticipa por intención (hover o foco sobre una opción o sobre las flechas), usando `getImageProps` para pedir exactamente el mismo `srcset` que se va a renderizar.
- Las siete imágenes grandes nunca se precargan juntas.

## Móvil y movimiento reducido

**Móvil:** la portada se recompone (titular → escenario → nombre → selector → CTA) en lugar de achicarse. El selector se desplaza dentro de sí mismo, con scroll snap y flechas visibles, y se centra solo en la opción activa. La página no se desborda horizontalmente ni a 320 px. Las opciones miden 61 px de alto. Sin parallax ni dependencia de hover, giroscopio o gestos. Alto del hero medido: 867 px a 375 × 812 y 847 px a 320 × 640. El nombre reserva dos líneas para que los nombres largos no desplacen el contenido.

**`prefers-reduced-motion`:** sin parallax, sin animaciones de entrada, sin desplazamientos (`MotionConfig reducedMotion="user"` más variantes con 0 px) y fundidos de 120 ms. La funcionalidad es la misma.

**Sin JavaScript:** el HTML del servidor ya trae el titular, el escenario con opacidad 1, las siete opciones y el CTA, que funciona como enlace a `#consulta`.

## Componentes modificados

| Archivo | Cambio |
|---|---|
| `src/components/HeroShowroom.tsx` (nuevo) | Showroom: escenario, nombre, selector, CTA y carga de imágenes |
| `src/components/HeroShowroom.module.css` (nuevo) | Composición, recomposición móvil, microinteracciones, entrada CSS y movimiento reducido |
| `src/components/useStageParallax.ts` (nuevo) | Parallax con `MotionValue` y sus condiciones de activación |
| `src/lib/showroom.ts` (nuevo) | `wrapIndex`, `formatPosition` y `changeDirection` (lógica pura, con tests) |
| `src/components/LeadExperience.tsx` | Renderiza el showroom y le pasa `handleModelPick` |
| `src/app/page.tsx` | Deja de renderizar el `Hero` anterior: la portada vive dentro de `LeadExperience`, que ya era cliente |
| `src/content/campaign.ts` | Textos del hero y del showroom, título de la grilla y referencias a los logos PNG |
| `src/components/Hero*.tsx/.css`, `HeroVisual*` | Eliminados (reemplazados) |
| `package.json` | `motion` 15.0.2 (versión exacta) |

La página sigue siendo un Server Component. La interactividad está limitada a `LeadExperience` (hero, grilla y formulario, que ya compartían estado).

## Pruebas realmente ejecutadas

Scripts del repositorio sobre el build final:

- `npm run typecheck`: OK.
- `npm run lint` (`--max-warnings=0`): OK.
- `npm test`: 53 tests en 5 archivos, incluido `tests/showroom.test.ts`.
- `npm run build`: OK.

Navegador (Playwright + Chrome headless, build de producción local). Scripts y salidas en `docs/capturas/hero-interactivo/verificacion/`.

`hero.mjs` (**60/60**) comprueba:

- 1440, 1024, 768, 375 y 320 px sin desbordes horizontales ni errores de consola, de hidratación o de recursos (4xx/5xx).
- Ningún nombre se corta a mitad de palabra en ningún ancho. Esta comprobación se sumó después de que la revisión del video detectara "SCRAMBLE/R" en el nombre grande; se corrigió.
- Sin JavaScript: titular, CTA, siete opciones y escenario visibles.
- Los siete modelos: opción activa única, nombre, escenario e indicador `0N / 07` coinciden.
- Cambios rápidos: gana la última elección con una sola capa. Durante una transición, la capa y el nombre entrantes coinciden.
- Teclado: siguiente y anterior (Enter y Espacio, recorrido circular), Tab entre opciones con foco visible, Enter activa.
- CTA: selecciona `tracker-400`, enfoca `lead-firstName` por debajo del encabezado y no hace ningún pedido a `/api/leads`.
- Explorar no completa el formulario ni pisa una selección previa. "Ver todos los modelos" lleva a `#modelos`.
- Parallax: fondo de 10,9 px, escenario de 5,0 px y titular inmóvil. Vuelve a 0 al salir.
- Táctil 375 px: sin parallax, el selector se desplaza solo y se centra en la opción activa, el CTA funciona y no hay envío.
- Movimiento reducido: sin parallax, sin animación de entrada y sin desplazamientos en el cambio.

`images.mjs` (**12/12**) corre sobre una copia temporal de la app fuera del repositorio, con dos imágenes neutras de prueba (no son motos, no se publican), una ruta inexistente y 1,8 s de latencia simulada. Comprueba:

- Preload solo de la imagen inicial y anticipación por hover.
- Con conexión lenta se mantienen la imagen y el nombre anteriores con el aviso de carga; después cambian juntos.
- Un error de carga muestra el estado editorial con el nombre correcto.
- Una carga lenta anterior no pisa la última elección.
- No hay parallax sobre una fotografía opaca y sí en los estados editoriales.

Grabaciones, revisadas con un modelo de análisis de video:

- `hero-showroom-escritorio.webm`
- `hero-showroom-movil.webm`
- `hero-showroom-movimiento-reducido.webm`

Capturas: `docs/capturas/hero-interactivo/antes/publicada/` (versión publicada en Vercel antes del cambio) y `docs/capturas/hero-interactivo/despues/`.

### Rendimiento (antes y después, mismas condiciones)

Build de producción local, 375 × 812 móvil, CPU ×4, red limitada (150 ms, 1,6 Mbps). Mediana de 5 corridas con `perf.mjs`. El JS comprimido se midió con `jsbytes.mjs` (CDP).

| Métrica | Antes (`4a8a640`) | Después |
|---|---|---|
| FCP | 460 ms | 480 ms |
| LCP | 460 ms | 480 ms |
| CLS | 0 | 0 |
| TBT (long tasks) | 73 ms | 58 ms |
| `load` | 1288 ms | 1467 ms |
| JS transferido (comprimido) | 149,1 KB | 188,5 KB (+39,4 KB, principalmente `motion`) |

El LCP es el titular de texto, que no depende de la animación. La diferencia de 20 ms en FCP/LCP es chica y no se midió la variación entre corridas, así que no se afirma que sea significativa. El costo concreto es el peso del JS. Estas cifras no son puntuaciones de Lighthouse ni anticipan resultados en producción.

## Pendientes

- Fotografías oficiales por modelo (y, si se quiere parallax sobre producto, recortes autorizados con fondo transparente más una marca en el catálogo que indique que son capas separables).
- Aprobación comercial de titular, textos de apoyo, CTA y título de la grilla.
- Tipografía DIN con licencia web (sigue Arial del sistema).
- La recepción de consultas sigue deshabilitada (503), con el aviso de revisión intacto.
