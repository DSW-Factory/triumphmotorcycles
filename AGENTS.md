# AGENTS.md — Triumph Argentina landing kit

## Alcance

Este repositorio es un kit de especificación e implementación para una landing comercial de Triumph Argentina. No es la aplicación productiva del sitio corporativo.

## Lectura obligatoria

1. `README.md`
2. `docs/01_especificacion.md`
3. `docs/02_prompt_cursor.md`
4. `docs/03_aceptacion_y_pendientes.md`
5. `data/catalogo-inicial.json`
6. `brand/LEER-ANTES-DE-USAR.md`
7. `prototype/` (referencia UX no productiva)

## Reglas

- Diferenciar requisitos **confirmados**, **propuestos** y **pendientes**.
- No inventar fotografías de modelos, precios, cuotas, stock, prestaciones, testimonios, destinatarios de leads ni textos legales.
- No tratar envíos ficticios del prototipo como reales.
- Etapa A vive en `app-web/`. Conservar `prototype/` intacto como referencia.
- Fuente única de modelos y concesionarios: `data/catalogo-inicial.json`.
- `basePath` de la app: `/landing`. No crear `app/landing` duplicando el prefijo.
- Hasta conectar almacenamiento real, el endpoint de leads debe fallar de forma explícita (salvo modo demo no productivo con banner claro).

## Etapas

| Etapa | Contenido |
|---|---|
| A | Interfaz, contratos, catálogo, formulario, gracias, endpoint explícitamente no configurado |
| B | Datos, RLS, panel editorial |
| C | Envío confiable (persistencia + outbox) |
| D | Medición, pruebas amplias y despliegue |
