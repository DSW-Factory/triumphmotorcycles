# Fuentes web — pendientes de entrega

El sitio oficial de Triumph Argentina renderiza **DIN2014-Demi-kruso** (variante web de DIN 2014).

## Evidencia

- URL inspeccionada: https://www.triumphmotorcycles.com.ar/
- `@font-face` servidos desde `/triumph-website/fonts/354CB7_*_0.woff2` (no redistribuibles desde este repositorio).
- **Rendered:** `DIN2014-Demi-kruso` en titular de contenido, navegación y cuerpo (Playwright, 2026-12-10).

## Material que debe aportar marca / proveedor del sitio

| Peso CSS | Uso en la landing |
|---|---|
| 300 | Titulares de portada y secciones |
| 400 | Cuerpo, párrafos, campos de formulario, navegación secundaria |
| 500 | Énfasis puntuales (opcional) |
| 700 | Reservado; evitar sintetizar negrita si no existe el archivo |

Formato preferido: **woff2** (+ woff de respaldo). Nombres sugeridos al copiar en `app-web/public/fonts/din/`:

- `din2014-light.woff2` (300)
- `din2014-regular.woff2` (400)
- `din2014-medium.woff2` (500)
- `din2014-bold.woff2` (700)

Tras recibirlos, descomentar los `@font-face` en `app-web/src/styles/fonts.css`.

## Fallback provisional (hoy)

Arial del sistema, declarada después de la familia corporativa en `--font-sans`. **No** es la fuente oficial; la landing documenta la diferencia hasta contar con los archivos.