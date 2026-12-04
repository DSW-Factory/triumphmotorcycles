# Triumph Argentina — landing de campaña

Kit de especificación e implementación para una landing comercial bajo `www.triumphmotorcycles.com.ar/landing`.

## Contenido del kit

| Ruta | Uso |
|---|---|
| `docs/` | Especificación, prompt de implementación, aceptación |
| `data/catalogo-inicial.json` | Fuente única de modelos y concesionarios |
| `brand/` | Reglas de marca; assets oficiales pendientes |
| `prototype/` | Referencia UX no productiva |
| `app-web/` | Aplicación Next.js (etapa A+) |

## Estado

**Etapa A** (interfaz y contratos) se implementa en `app-web/`. Etapas B–D (datos/panel, envío confiable, medición/despliegue) quedan pendientes.

El catálogo inicial fue reconstruido a partir del brief/prototipo (7 modelos) y nombres públicos de concesionarios (10, sin emails). Debe reemplazarse por el JSON aprobado del brief cuando esté disponible.

## App web

```bash
cd app-web
cp .env.example .env.local   # DEMO_MODE=true solo en no productivo
npm install
npm run dev                  # http://localhost:3000/landing
npm run typecheck
npm run test
npm run build
```

Ver `app-web/README.md` para contratos, variables y pendientes.
