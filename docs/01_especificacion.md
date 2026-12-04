# Especificación funcional y técnica
## Landing de campaña | Triumph Argentina | v0.1

### 1. Resultado buscado

Propuesta: una landing para captar consultas comerciales sobre modelos promocionados y derivarlas al circuito comercial aprobado, conservando una experiencia de marca coherente. No es una tienda, un configurador ni un sistema de reserva de test rides.

**Confirmado por el cliente:** formulario de siete campos, siete modelos iniciales, diez concesionarios, modelos modificables con el tiempo, acceso de un usuario para cambiar componentes principales y redirección a agradecimiento.

**Propuesto, no aprobado todavía:** captación de leads como objetivo principal; seis campos obligatorios y mensaje opcional; panel limitado a bloques definidos; registro persistente; notificaciones recuperables; medición de conversiones; protección antispam; tecnologías y textos que siguen.

**Pendiente:** destinatarios, CRM, responsable legal, ruta de publicación autorizada, fotografías, contenido comercial y plazos. No asumir que la persona copiada en el brief será destinataria de los leads.

### 2. Publicación y rutas

Destino solicitado: `www.triumphmotorcycles.com.ar/landing`. Es una ruta dentro del host existente. Un subdominio sería `landing.triumphmotorcycles.com.ar`.

Manteniendo /landing, construir la aplicación con `basePath: '/landing'`. El proveedor del sitio actual debe poder dirigir /landing y todas sus subrutas a la aplicación Vercel, o alojarla dentro de su plataforma. DNS no puede seleccionar una ruta HTTP.

Rutas públicas propuestas:

| Ruta externa | Archivo Next.js relativo a app/ | Uso |
|---|---|---|
| /landing | page.tsx | Landing |
| /landing/gracias | gracias/page.tsx | Confirmación posterior a registro |
| /landing/admin | admin/page.tsx | Editor protegido |
| /landing/admin/login | admin/login/page.tsx | Acceso protegido |
| /landing/api/leads | api/leads/route.ts | Recepción servidor |
| /landing/_next/... | Generado por Next.js | Recursos de la aplicación |

No crear app/landing y a la vez configurar basePath /landing: duplicaría el prefijo. Los enlaces Next administran su basePath; las URLs usadas en fetch e imágenes deben tratarse expresamente. Probar solicitudes POST, cookies, redirects, recursos estáticos y parámetros UTM a través del proxy.

No solucionar la integración con un iframe. No apuntar todo el dominio principal a Vercel para resolver solo esta ruta. Si el proveedor no permite enrutar /landing, presentar el subdominio real como alternativa que requiere aprobación, no como cambio silencioso.

### 3. Arquitectura recomendada

Next.js con App Router y TypeScript para interfaz y endpoint de recepción. Vercel para despliegues y entornos de revisión. GitHub privado para el código. Cursor para desarrollo asistido. Supabase administrado para PostgreSQL, autenticación y almacenamiento de medios. Panel pequeño dentro de la propia aplicación, no acceso al tablero técnico de Supabase para el editor.

El servicio de correo se selecciona después de definir remitente y aprobación corporativa. La integración CRM no se presupone. Turnstile puede usarse sin migrar DNS a Cloudflare. La limitación de solicitudes debe persistir entre instancias; no usar un Map en memoria como protección productiva en serverless.

EasyPanel no es obligatorio. Tiene sentido si se decide operar un backend/CMS propio, pero agrega responsabilidades de servidor, actualizaciones y respaldos. Evitar Vercel + EasyPanel + un segundo CMS sin una necesidad concreta.

Seleccionar un plan Vercel apto para uso comercial: no presupuestar Hobby como alojamiento de esta campaña. Definir titularidad de las cuentas, costos recurrentes, responsable de soporte y alertas de consumo. Mantener secretos y datos reales separados entre desarrollo, preview y producción.

### 4. UX y estructura

Header compacto con logo oficial sobre fondo oscuro y una acción principal: CONSULTAR. No replicar toda la navegación corporativa.

Hero con fotografía oficial a color, titular breve alineado a la izquierda y CTA al formulario. Propuesta de texto pendiente de aprobación: TU PRÓXIMA TRIUMPH EMPIEZA ACÁ. Bajada: Elegí el modelo que te interesa y el concesionario donde querés recibir asesoramiento.

Los modelos se muestran en un bloque corto y editable. Seleccionar CONSULTAR ESTE MODELO completa el desplegable y lleva al formulario; no envía nada. Los siete modelos del brief siguen disponibles aunque el portal corporativo muestre otras familias.

Un solo formulario real. En escritorio se propone una grilla legible de dos columnas para nombre/apellido y teléfono/mail; los desplegables y mensaje disponen del ancho necesario. En móvil, una sola columna. Botón de acceso al formulario visible sin superponer el teclado ni el consentimiento. Ningún popup obligatorio, carrusel automático o video pesado en la primera versión.

Footer mínimo con aviso de privacidad aprobado, responsable de campaña cuando corresponda y enlaces legales. No agregar WhatsApp, precios, cuotas, stock, promociones, garantías o compromisos de respuesta sin aprobación.

### 5. Marca: requisitos derivados del manual adjunto

Referencia disponible: Master Brand Guidelines, versión 1, septiembre de 2018. No certificar que es la última versión. Las páginas 117 y 127 remiten a guías web complementarias que deben solicitarse al responsable de marca.

Paleta digital transcrita de p. 53: negro #000000; blanco #FFFFFF; silver #AAAAAA; rojo #CD192D; azul #0062C8; crema #F6EEDE. Propuesta de interfaz: negro/blanco dominantes y rojo para acción principal, evitando usar todos los acentos a la vez. Silver no se usará para texto de bajo contraste. Cualquier gris funcional adicional se documenta como token de interfaz, no como nuevo color corporativo.

Tipografía: la p. 47 especifica DIN para web y Arial cuando DIN no está disponible. Brokman es la referencia primaria de marca, pero no debe sustituirse la regla web por una preferencia de diseño. No descargar o distribuir fuentes de terceros sin licencia web. Prototipo: Arial del sistema.

Titulares breves, jerarquía clara, alineación izquierda, sin espaciado exagerado, siguiendo p. 46. Fotografías a color, sin monocromo, sepia o tintes no aprobados (p. 56); usar archivos de campaña del DAM o suministrados por el cliente (p. 57), no recortes del PDF de baja resolución. No generar motos ficticias ni usar la foto de un modelo para representar otro.

Logos: no deformar, recolorear, aplicar sombras ni invertir con CSS. Preservar la variante negativa y su espacio libre. El AI del badge suministrado contiene TRIUMPH; no confundirlo con el símbolo aislado de uso restringido. Solicitar el master FTR cuando sea requerido para marketing; no reconstruirlo. Validación de marca previa a publicar.

### 6. Formulario

Obligatoriedad siguiente propuesta para validación: Nombre, Apellido, Teléfono, Mail, Modelo de interés y Elegir concesionario obligatorios; Mensaje opcional. El cliente no especificó esta regla expresamente.

| Campo | Interfaz | Regla propuesta |
|---|---|---|
| Nombre | text; given-name | Recortar espacios externos; 1-100 caracteres; aceptar Unicode |
| Apellido | text; family-name | Igual; no prohibir apóstrofes ni apellidos compuestos |
| Teléfono | tel; autocomplete tel | Parser telefónico con región AR por defecto; admitir internacional |
| Mail | email; autocomplete email | Validación sintáctica en cliente y servidor; no afirmar verificación del buzón |
| Modelo de interés | select | Solo registros activos; placeholder no seleccionado por defecto |
| Elegir concesionario | select | Solo registros activos; valor estable, no email del destinatario |
| Mensaje | textarea | Opcional; máximo propuesto 2000 caracteres; texto plano |

Fuente única del catálogo inicial: `data/catalogo-inicial.json`. IDs estables e inmutables aunque cambie el nombre. No codificar otra lista divergente en el formulario. No inferir stock o disponibilidad por figurar en el catálogo de campaña.

Preselección por `?modelo=speed-400` o CTA admitida solo si coincide con un modelo activo; el visitante puede cambiarla. Validar nuevamente en servidor al enviar, incluyendo el caso de un modelo desactivado mientras la persona completa el formulario.

Proponer aviso de privacidad e información sobre finalidad/destinatarios aprobados por el cliente. Separar el eventual opt-in opcional de marketing de la gestión de la consulta; nunca premarcarlo ni condicionarle el envío. Registrar versión del texto legal y evidencia de la elección. Un checkbox no garantiza por sí solo el cumplimiento legal.

### 7. Recepción y agradecimiento

Secuencia propuesta:

1. Validación de formato en cliente y controles accesibles.
2. POST al endpoint propio, con idempotency key aleatoria por intento lógico; reutilizarla cuando se reintenta la misma solicitud.
3. Servidor: límites de tamaño y frecuencia, origen permitido, validación de campos, catálogo activo, consentimiento y Turnstile por Siteverify. No confiar en los campos recibidos para destinatarios o permisos.
4. Guardar lead + evento de notificación pendiente en una transacción durable. Restricción única para la clave de idempotencia. Para reintentos, devolver el resultado anterior solo si coincide la huella de la solicitud; no duplicar ni sobrescribir otra consulta.
5. Confirmar al navegador solo después del commit. Si falla el correo pero la consulta está guardada, conservar el lead y reintentar la notificación desde una cola/outbox; no pedir al visitante que repita su solicitud.
6. Redirigir a /landing/gracias con una constancia de sesión opaca y corta o mecanismo equivalente. Nunca poner nombre, mail, teléfono o mensaje en la URL.

El servidor debe responder un error controlado si no puede guardar. El frontend conserva los datos en memoria y muestra el error; no redirige a agradecimiento. No guardar datos personales del formulario en localStorage para resolver errores.

Confirmación propuesta: RECIBIMOS TU CONSULTA. Gracias por tu interés en Triumph. Nuestro equipo se pondrá en contacto con vos. No prometer 24 horas ni una prueba de manejo si no se aprobó esa operación. Ajustar el texto cuando se confirme quién responde.

/gracias y /admin no se indexan. Visitar directamente /gracias o recargarla no crea un lead ni dispara una conversión. El atributo noindex no reemplaza la autenticación de /admin.

### 8. Panel editorial

Un editor autorizado con cuenta individual; no habilitar registro público ni una contraseña compartida dentro del código. Permisos de editor asignados fuera del frontend por el responsable del sistema. Autenticación gestionada, recuperación, expiración de sesión y segundo factor recomendado.

Editar: titular/bajada/CTA, imagen desktop y mobile con alt y punto focal, textos del formulario y agradecimiento, modelos (alta, nombre, orden, imagen, activar/desactivar), concesionarios (nombre, orden, estado) y bloques auxiliares aprobados. Los destinos privados de leads requieren permisos y validación adicionales; no se envían al navegador público.

No exponer edición de HTML arbitrario, JavaScript, scripts de seguimiento, CSS, colores corporativos o secretos. Es un editor de contenido sobre una plantilla, no un page builder libre.

Flujo editorial propuesto: borrador, vista previa protegida y publicación. Guardar revisiones y auditoría básica; usar control de versión para evitar que una pestaña vieja sobrescriba cambios nuevos. Al publicar, invalidar la caché de contenido. No lanzar un build por cada cambio de nombre de modelo.

La lectura de leads y su exportación son un permiso separado a validar. Se puede gestionar inicialmente por el CRM/circuito aprobado sin ampliar el editor a un CRM. No permitir borrar modelos con historial; desactivar y conservar la relación y los nombres históricos.

### 9. Modelo de datos propuesto

| Entidad | Contenido | Acceso |
|---|---|---|
| landing_settings / content_versions | Borrador, publicado, textos, medios, revisión | Público: solo versión publicada |
| models | ID estable, nombre, imagen, activo, orden | Público: solo activos/publicados |
| dealers | ID estable, nombre, activo, orden | Público: datos de presentación |
| dealer_routing | Destinos aprobados de notificación o CRM | Solo servidor/operador autorizado |
| leads | Contacto, mensaje, modelos y concesionario con snapshot, fecha UTC, consentimientos, atribución permitida | Privado; sin lectura ni escritura anónima directa |
| notification_outbox | Lead, destino lógico, estado, intentos, siguiente intento | Solo servidor |
| editor_allowlist | Usuario autorizado y rol | Sin autoadición desde el navegador |
| audit_log | Cambios y publicación | Privado; minimizar datos personales |

Habilitar RLS en tablas expuestas y revisar grants, policies y funciones. La clave publishable no autoriza por sí misma. Las claves privilegiadas de servidor nunca llevan prefijo NEXT_PUBLIC ni se incluyen en bundles. No confiar solo en ocultar botones o proteger una ruta visual: cada mutación y consulta privada valida sesión y permisos.

### 10. Seguridad, privacidad y operación

Turnstile se valida en servidor con hostname/acción esperados; manejar expiración y repetición de token sin perder el formulario. Añadir rate limiting distribuido, límite del cuerpo HTTP, validación de esquemas y controles de origen. Controles anti-CSRF apropiados para mutaciones del admin con cookies. Escapar contenido al renderizar; tratar mensaje como texto plano.

Carga de medios con límite de tamaño, verificación de tipo real, variantes optimizadas y alt. No permitir SVG arbitrario subido por editor ni URLs remotas arbitrarias procesadas por servidor; prevenir contenido activo y SSRF. Los SVG de marca son assets revisados del repositorio.

Registros técnicos sin cuerpos del formulario, tokens ni direcciones personales. HTTPS y headers de seguridad probados con Next, Supabase y Turnstile. Restringir caché pública a contenido público; admin, auth, API y confirmaciones privadas usan no-store cuando corresponda.

Legal debe definir responsable del tratamiento, finalidad, destinatarios, contacto para derechos, retención, encargados y transferencias internacionales. Revisar Ley 25.326 y guías AAIP. Implementar borrado y respaldos acordes a la política; probar restauración y acceso. No activar analítica publicitaria antes de aprobar su tratamiento y mecanismos de consentimiento.

### 11. Medición y calidad

Proponer GA4 generate_lead solo tras registro confirmado; no por click ni por page_view de gracias. Una recarga no debe duplicarlo. Documentar deduplicación de eventos si se combina navegador/servidor. La base de datos es la fuente de verdad de consultas: un bloqueador puede impedir la medición del navegador.

Eventos auxiliares opcionales: model_select, form_start y form_error sin valores personales. Atribución: whitelist de campos UTM y parámetros de campaña, límites de longitud y exclusión de PII. No enviar emails, teléfonos, nombres, mensajes ni URLs completas con datos a analytics. Definir qué se captura antes/después del consentimiento.

Objetivos, no resultados garantizados: WCAG 2.2 AA; LCP <= 2.5 s, INP <= 200 ms y CLS <= 0.1 en percentil 75 cuando haya datos reales. Evaluar móvil y escritorio, navegación por teclado, foco visible, labels persistentes, errores asociados y zoom. Las pruebas de laboratorio no sustituyen métricas de usuarios reales.

### 12. Fuera de la primera versión

Ecommerce, pagos, stock en tiempo real, cotizador financiero, configurador de motos, agendas de test rides, cuentas de consumidores, múltiples roles de concesionario, automatizaciones de marketing y CMS libre de diseño. Cualquier incorporación cambia alcance y requiere definición.
