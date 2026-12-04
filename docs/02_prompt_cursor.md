# Prompt de implementación para Cursor

Copiar el siguiente bloque como instrucción de trabajo. Adjuntar los archivos mencionados cuando el editor no los incorpore automáticamente.

---

Actuá como desarrollador senior full-stack y especialista en UX accesible. Implementá una landing comercial para Triumph Argentina usando este kit como especificación, no como aplicación productiva existente.

Leé primero README.md, docs/01_especificacion.md, docs/03_aceptacion_y_pendientes.md, data/catalogo-inicial.json y brand/LEER-ANTES-DE-USAR.md. Inspeccioná los logos y el prototipo. Diferenciá requisitos confirmados, propuestas y pendientes. No deduzcas contenido de los audios; no hay transcripción verificada.

No modifiques archivos existentes destructivamente ni publiques en servicios externos sin autorización. No uses secretos reales ni datos personales en pruebas. No inventes fotografías de modelos, precios, cuotas, stock, especificaciones, testimonios ni plazos de respuesta. Las piezas visuales faltantes se marcan como pendientes.

ARQUITECTURA

Aplicación Next.js con App Router, TypeScript estricto y versiones estables compatibles verificadas en documentación oficial y registro de paquetes al inicializar. Fijá lockfile. Usá una sola estrategia de estilos coherente; CSS Modules o Tailwind son aceptables, pero no mezcles sistemas sin necesidad. No uses librerías de animación pesadas.

Vercel para despliegue, Supabase administrado para PostgreSQL, Auth y Storage; panel editorial propio. Cliente Supabase de servidor/SSR según documentación vigente; verificá permisos en cada operación, no solo en middleware/proxy. No confíes en getSession como prueba suficiente de autorización en servidor. No agregues EasyPanel, otro CMS ni un servicio extra si no hay necesidad.

Configurar basePath /landing. app/page.tsx sirve /landing; app/gracias/page.tsx sirve /landing/gracias; app/api/leads/route.ts sirve /landing/api/leads. No duplicar app/landing. Probar también recursos, fetch, imágenes, auth y redirects bajo el prefijo. No tocar DNS del sitio principal.

ETAPA A - INTERFAZ Y CONTRATOS

Crear la aplicación productiva en una carpeta app-web dentro del kit, sin confundirla con el directorio app de Next.js. Crear package.json, scripts dev/build/typecheck/test, configuración y README. Conservar prototype como referencia no productiva. Implementar landing, formulario y página gracias; separar componentes de presentación de repositorios de datos.

Reproducir los siete modelos y diez concesionarios exactamente desde data/catalogo-inicial.json. Usar IDs inmutables y una única fuente para tarjetas y desplegables. No inferir nuevos modelos a partir de la web corporativa. Seleccionar un modelo precompleta el formulario sin enviar. Aceptar ?modelo solo para IDs activos y permitir cambiar la selección.

Diseño: negro/blanco con rojo #CD192D para CTA; DIN solo con licencia web, Arial del sistema como alternativa prevista por el manual; alineación izquierda y fotografía oficial a color. Respetar logos negativos sobre fondo oscuro. Sin efectos de logo, logos inventados, fuentes descargadas sin permiso ni fotografías extraídas del PDF.

Usar los campos del brief. Aplicar como propuesta configurada seis campos obligatorios y mensaje opcional de 2000 caracteres. Labels visibles, autocomplete, teclado tel/email, estados de foco, errores junto al campo y resumen accesible. Validación Unicode de nombres sin restricciones ASCII innecesarias. No completar un correo de destinatario desde el cliente.

No simular éxito en producción. Hasta conectar almacenamiento real, el endpoint falla de forma explícita indicando que falta configuración, y no redirige a gracias. El modo demo solo puede estar en un entorno no productivo, con banner claro y sin captar datos reales.

ETAPA B - DATOS, PERMISOS Y PANEL

Crear migraciones y seed para las entidades indicadas en la especificación. Incluir RLS, grants explícitos y pruebas de acceso con anon, autenticado no autorizado y editor. Separar dealer_routing de la información pública. Leads privados: sin SELECT/INSERT directo para anon. Credenciales privilegiadas solo en servidor, nunca NEXT_PUBLIC. Revisar funciones SECURITY DEFINER, fijar search_path y permisos de ejecución cuando se necesiten.

Provisionar el editor por un proceso de administración seguro documentado; registro público deshabilitado. Nadie puede agregarse a su propio allowlist ni elevarse mediante user_metadata. Implementar login, logout, recuperación y autorización en servidor. Recomendar MFA y definir el procedimiento de recuperación.

Panel sencillo: editar hero, imágenes, alt, textos, CTA; alta/edición/orden/activación de modelos y concesionarios; gracias. Implementar borrador, vista previa privada, publicación e historial. Evitar sobrescrituras con versión de contenido. Actualizar contenido sin redeploy mediante invalidación de caché. No permitir HTML, JS, CSS, scripts publicitarios ni edición de secretos. Desactivar modelos con historial, no borrarlos.

Uploads limitados a formatos raster permitidos, verificar tipo real y tamaño, generar imágenes optimizadas. No aceptar SVG arbitrario ni URLs remotas arbitrarias del editor. Privilegios de lectura/exportación de leads separados; no crear un CRM no solicitado.

ETAPA C - ENVÍO CONFIABLE

POST /landing/api/leads con validación compartida cliente/servidor, catálogos activos y consentimiento aprobado. Límite de body y frecuencia persistente, protección de origen y controles anti-CSRF para operaciones admin. Turnstile con Siteverify en servidor, hostname/acción esperados y manejo de expiración. Cuando falten secretos de seguridad en producción, fallar cerrado.

Registrar lead y outbox en transacción durable; idempotency key única y comprobación de huella para reintentos. Guardar nombres históricos de modelo/concesionario, versión de campaña, consentimiento y atribución permitida. No usar JSON local o memoria del proceso como persistencia.

Derivar notificaciones solo a destinos aprobados del lado servidor. Si el destino no está definido, documentar el bloqueo; no inventar correos y no usar automáticamente la dirección de quien figura copiado en el brief. Implementar worker/cron de outbox con reintentos, backoff y alerta de fallos; no usar una promesa sin esperar después de la respuesta como único mecanismo de entrega. Registrar estado durable sin exponer PII en logs.

Redirigir a gracias solo después del commit. En error de base, conservar los campos en memoria y permitir reintento con la misma clave. Una falla del correo no duplica el lead. La URL de gracias no contiene PII. Abrir gracias directamente o recargar no dispara una conversión.

ETAPA D - MEDICIÓN, PRUEBAS Y DESPLIEGUE

Integrar GA4/GTM solo con IDs y criterio de privacidad aprobados. Disparar generate_lead una vez tras confirmación; no por click, validación cliente ni vista de gracias. Deduplicar según la arquitectura elegida. Ningún nombre, mail, teléfono, mensaje ni URL con PII llega a analytics. Metadatos de campaña se capturan mediante whitelist. No activar Meta Pixel sin definición.

Pruebas unitarias de esquemas y catálogos; integración DB/RLS/outbox; E2E del formulario, reintentos y gracias; navegación por teclado y móvil. Ejecutar build, typecheck y tests. Reportar qué pruebas se ejecutaron realmente y cuáles requieren credenciales. No afirmar cumplimiento WCAG ni rendimiento sin verificación. Objetivos: WCAG 2.2 AA y Core Web Vitals indicados en el brief.

Preparar entornos separados y .env.example sin secretos. Documentar dominio, proxy /landing, cookies, allowlist de orígenes, caché, TLS, backups, restauración, alertas y rollback. Bloquear indexación de previews, gracias y admin. Proteger realmente las previews privadas. No publicar el prototipo HTML como producción.

Al terminar cada etapa informar archivos creados, instrucciones para ejecutar, pruebas y pendientes concretos. No cambiar alcance en silencio. La salida final debe incluir código, migraciones, seed, pruebas, README y un registro de configuraciones que dependen del cliente.

---

Recomendación operativa: trabajar por etapas y revisar los diffs. No pedir al agente que publique todo sin revisar autenticación, permisos y recepción real de leads.
