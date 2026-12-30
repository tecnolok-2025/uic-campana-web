# Unión Industrial de Campana — UIC Web V0.2.4

**30 de diciembre de 2026 · Rescate documental y copias de consulta**

Se recuperaron 371 de los 375 PDF pendientes. Se conservan los 69 anteriores y los originales intactos. De los recuperados, 59 tienen una copia de consulta optimizada; 312 se sirven sin cambios. Cuatro enlaces quedan pendientes. El catálogo registra 444 referencias con su fuente y fecha asociada cuando consta. En Memoria institucional > Archivo documental PDF hay un buscador cronológico inicial.

## Actualización desde V0.2.3 (mismo GitHub y Render)

1. Descomprimir el parche y subir sus archivos a la raíz de `tecnolok-2025/uic-campana-web`, rama main, conservando las rutas. No subir el ZIP. No resubir los paquetes contenido-XX.tar.gz de V0.2.3.
2. Descargar los siete grupos ZIP de consulta y extraerlos en una carpeta de trabajo. Cada grupo contiene varias carpetas `lote-NNN` que deben cargarse en `archivo-documental/contenido/`. En GitHub, navegar a `archivo-documental/contenido/`, usar Add file > Upload files y arrastrar **una carpeta lote-NNN completa cada vez**. No subir los ZIP de grupo. Mantener nombres y rutas. Confirmar el commit antes del siguiente lote. Cada archivo es de hasta 18 MiB; las carpetas son de hasta 40 MiB. Si la interfaz rechaza una carpeta por peso, subir sus archivos en dos pasos conservando la ruta.
3. Render conserva su configuración: Build Command `npm run build`, Start Command `npm start`, Health Check `/healthz`. No se requieren nuevas variables para estas copias de consulta ni otro servicio. Para evitar 31 despliegues, desactivar Auto-Deploy durante las cargas y al final ejecutar Manual Deploy > Deploy latest commit; volver a activar Auto-Deploy. El build verifica tamaño y SHA-256 de cada parte y reconstruye los PDF. Los incompletos permanecen pendientes; una parte alterada detiene el build.
4. Verificar `/healthz` y `/api/archivo-documental`: `local` debe indicar 69; `consultas` debe contener 371 al terminar. En la web, Memoria institucional > Archivo documental PDF. Revisar documentos de distintos años. No cambiar el dominio hasta verificar 440/444, recuperar los cuatro faltantes y revisar permisos de difusión de documentos de terceros.
5. Guardar los 371 originales como respaldo institucional usando el kit incluido y/o los ZIP de originales. No subir los originales pesados a main. No eliminar los documentos del sitio anterior hasta tener respaldo confirmado.

## Originales en GitHub Release (opcional, no requerido para consulta)

Si se desea preservar los originales en GitHub, crear un Release `archivo-uic-v1` y adjuntar los PDF UIC-PDF-NNN.pdf, sin renombrar. Si el Release es inmutable, cargar todo en borrador antes de publicarlo. El kit incluye descarga verificada y subida opcional mediante GitHub CLI, sin sobrescribir archivos. Configurar en Render las variables `UIC_ARCHIVE_REPO`, `UIC_ARCHIVE_TAG` y `UIC_ARCHIVE_GITHUB_TOKEN` (token fine-grained del repositorio con Contents: Read) solo para ofrecer acceso al original desde el portal. No compartir secretos. Los originales no se verán si el Release no se configura. El tráfico de Render está sujeto a sus límites de plan.

## Instalación completa

La distribución GitHub_Render contiene el código completo y los 69 PDF previos. Los siete grupos de consulta se entregan por separado por su tamaño. No crear otro servicio si ya está instalada la V0.2.3. 
El SMTP institucional y la clasificación temática enriquecida corresponden a una etapa posterior. Este parche no cambia Instagram ni los formularios. `npm run build && npm test` para verificar el código; la instalación real debe probarse en Render.

## Documentación previa de V0.2.3 (referencia histórica)

# Unión Industrial de Campana — UIC Web V0.2.3
**Revisión de despliegue — 30 de diciembre de 2026**

Esta revisión reemplaza V0.2.2. Contiene la web institucional, su archivo histórico (905 publicaciones), las imágenes y PDF locales, y UIC COM conectado a un servidor Node.js preparado para lectura de la cuenta oficial @uic_campana. No requiere bases de datos, Supabase, otro login OAuth ni realizar cargas manuales de Instagram. No incluye ninguna credencial.


## Actualizar desde V0.2.2 con el parche (recomendado)

**No crear otro repositorio ni otro Web Service.** La V0.2.2 ya está instalada. Descargar y extraer el parche V0.2.3; subir su contenido al mismo repositorio privado `tecnolok-2025/uic-campana-web`, rama `main`, conservando la estructura de carpetas. Incluye `index.html`, `server.mjs`, `contact.mjs`, `membership-catalog.json`, `package.json`, `README.md`, `.env.example` y `tests/contact.test.mjs`. Reemplazar cuando GitHub lo solicite y confirmar todos los cambios en un único commit. Los tres paquetes de contenido, el manifiesto, prepare-assets.mjs, instagram.mjs, render.yaml y las pruebas de Instagram **no se modificaron ni se vuelven a subir**. No modificar ni borrar las variables de Instagram en Render. Esperar a que Render publique automáticamente (o usar Manual Deploy → Deploy latest commit); verificar /healthz, que debe decir V0.2.3. Si hiciera falta volver atrás, usar el commit anterior (V0.2.2).

El diseño responsive agrega portada prioritaria para pantallas estrechas, navegación fija inferior (Inicio, Publicaciones, UIC COM, Hacete socio), menú con accesos grandes, deslizamiento del carrusel, áreas seguras de iPhone, tarjetas, imágenes sin recorte en publicaciones, selectores y formularios táctiles. El diseño de escritorio se conserva, excepto el formulario institucional mejorado. La visualización en iPhone/Safari y Android/Chrome físicos debe verificarse tras instalar; el motor de navegador de prueba local no estaba disponible.

## Contacto y Hacete socio (nueva sección)

Referencias contrastadas con https://uic-campana.com.ar/hacete-socio/: los 8 campos originales de empresa/contacto, CUIT, Rubro y clasificación Micro, Pequeña, Mediana tramo 1/2, Grande, las 33 actividades originales y la documentación para socios. Se organizaron en Logística, Servicios y Fabricación, con opciones múltiples, descripción libre de "Otra actividad" independiente por área y algunas nuevas especialidades propuestas. Se distinguen solicitud de alta, actualización de planilla técnica, cambio de datos, adhesión a débito automático y consultas/reclamos. Las planillas originales se enlazan en la web vigente. La UIC debe resguardar y alojar esos archivos antes de trasladar el dominio; no se copió ningún archivo bancario. Por seguridad, se permiten únicamente dos adjuntos PDF (hasta 3 MiB cada uno, inscripción y técnica); la adhesión al débito automático se gestionará por canal seguro, sin solicitar datos bancarios en la web. No hay análisis antimalware de adjuntos: la Secretaría debe tratarlos como no confiables.

### Envío institucional (desactivado hasta autorización y prueba)

El formulario prepara una vista previa local cuando falta la configuración; **no transmite datos ni simula envío**. Para habilitar el envío en Render, primero confirmar con Néstor el correo institucional, configurar un remitente verificado y el servicio HTTPS de envío (se preparó integración Resend, compatible con Render Free, que bloquea SMTP), y configurar un widget de protección contra abuso Cloudflare Turnstile para el dominio de Render y el futuro dominio UIC. No se crearon cuentas de terceros. Revisar costos/límites del proveedor antes de activar. Todas las variables se configuran en Render > Environment, nunca con valores reales en el repositorio:

- UIC_CONTACT_EMAIL: única dirección institucional de recepción de consultas y trámites.
- UIC_EMAIL_FROM: dirección de envío verificada por Resend (puede ser distinta de la de recepción).
- RESEND_API_KEY: secreto del proveedor de correo.
- UIC_TURNSTILE_SITE_KEY: clave pública del widget de seguridad.
- UIC_TURNSTILE_SECRET_KEY: secreto del widget.
- UIC_PUBLIC_ORIGINS: URL(s) HTTPS exacta(s), separadas por coma; si no se define, usa RENDER_EXTERNAL_URL.

Hasta completar las variables e integrar los servicios no se habilita el envío. La API verifica el origen, el token Turnstile en el servidor, actividades, datos, consentimiento y límites. Un correo va exclusivamente a UIC con los datos y adjuntos aceptados; el solicitante recibe un acuse con referencia, sin CUIT, otros datos ni adjuntos. Aceptación de correo por el proveedor no implica entrega confirmada ni alta de socio. No se guarda una base de datos de solicitantes en Render. La suscripción a comunicaciones se comunica como interés para que la UIC gestione el consentimiento, no ingresa automáticamente a Mailchimp. Validar el aviso de tratamiento de datos institucional, la seguridad de adjuntos, las bandejas reales y el flujo de alta antes de producción.

## 1. GitHub (instalación completa desde cero)

1. Descargar y descomprimir `UIC_Web_V0.2.3_GitHub_Render.zip`. No subir el ZIP entero.
2. Entrar en https://github.com/new. Crear un repositorio **privado** llamado `uic-campana-web` (o utilizar el repositorio privado existente si ya se está usando para esta web).
3. En el repositorio, elegir **Add file → Upload files** (en uno vacío, el enlace **uploading an existing file**). Arrastrar todos los archivos y la carpeta tests de la carpeta descomprimida; deben quedar en la raíz, no dentro de otra carpeta. Cada paquete de contenido es menor que 25 MiB; no hace falta descomprimir los archivos contenido-XX.tar.gz. Mantenerlos tal cual.
4. Confirmar con **Commit changes** y verificar que index.html, package.json, server.mjs, instagram.mjs, prepare-assets.mjs, contenido-manifest.json y todos los paquetes contenido-XX.tar.gz aparecen en la raíz, junto con render.yaml. La rama debe ser main.
5. Si se partió de un repositorio de una revisión anterior, eliminar connect-instagram.mjs, instagram-state.sql y cualquier instrucción o prueba del flujo OAuth antiguo; no mantener sus variables en Render. Es preferible comenzar con un repositorio limpio.
6. No subir .env ni tokens. El archivo .env.example solo documenta nombres.

## 2. Render (servidor web)

1. Entrar en https://dashboard.render.com/ y conectar GitHub.
2. Seleccionar **New → Web Service**, autorizar acceso al repositorio privado uic-campana-web y seleccionarlo.
3. Configuración:
   - Name: uic-campana-web (o un nombre disponible).
   - Branch: main.
   - Runtime: Node.
   - Root Directory: en blanco.
   - Build Command: `npm run build` (verifica y descomprime los archivos institucionales).
   - Start Command: `npm start`.
   - Instance Type: Free, si está disponible y se acepta la demora de arranque.
   - Health Check Path, en Advanced: `/healthz`.
   - Auto-Deploy: habilitado para que los futuros commits de main publiquen una nueva revisión.
4. En Environment se pueden establecer desde ahora los tres valores no secretos:
   ```
   IG_EXPECTED_USERNAME=uic_campana
   IG_API_VERSION=v26.0
   IG_CACHE_SECONDS=300
   ```
   Dejar IG_USER_ID e IG_ACCESS_TOKEN sin definir hasta obtenerlos. La web seguirá funcionando; UIC COM informará que falta la conexión.
5. Elegir Deploy Web Service. Cuando Render muestre el servicio activo, abrir la URL que asignó (terminada en .onrender.com) y compartirla para revisión. Comprobar /healthz y /api/instagram agregándolos a la URL del servicio; la primera ruta debe responder ok, y la segunda debe retornar status pending hasta la autorización. No se requiere comprar un dominio.
6. **Importante:** repositorio privado no significa sitio privado. La URL de Render será accesible públicamente a quien la conozca; revisar el contenido y no compartir la URL si la institución aún no autoriza su difusión. La función de administración de borradores heredada de la maqueta es local al navegador, no constituye una administración autenticada compartida. No ingresar información confidencial allí. No sustituir el sitio oficial hasta validar esta revisión.
7. El plan gratuito puede suspenderse tras 15 minutos sin solicitudes; al volver a abrir el sitio puede demorar aproximadamente un minuto. No garantiza operación continua. La sincronización se realizará al volver a estar activo. Si se necesita servicio siempre encendido, evaluar el plan correspondiente.
8. Alternativa: crear un Blueprint con el render.yaml incluido; no es obligatorio.

## 3. Melina: autorización institucional por única vez

Ya se creó el portfolio Unión Industrial de Campana, la app UIC COM y la configuración UIC COM - Solo lectura. La invitación de Melina fue enviada. La conexión de Instagram y la credencial aún están pendientes.

1. Melina abre el correo de invitación y lo acepta con su propia cuenta de Facebook. Si no lo encuentra, revisar correo no deseado. Si la invitación venció, reenviarla desde el portfolio.
2. En https://business.facebook.com/settings/ selecciona el portfolio Unión Industrial de Campana. En **Cuentas → Cuentas de Instagram → Agregar** vincula la cuenta institucional @uic_campana. Ella inicia sesión directamente en Meta/Instagram y completa la autenticación que le soliciten. No tiene que entregar la contraseña ni códigos de autenticación a nadie.
3. Confirmar que la cuenta figure en el portfolio correcto y que exista el acceso necesario para UIC COM. Si la cuenta pertenece a otro portfolio o Meta requiere una página vinculada, revisar con Melina antes de modificar la propiedad de activos.
4. Desde el portfolio, una persona con autorización administra **Usuarios → Usuarios del sistema**. Si Meta permite el flujo para activos propios, crear un usuario del sistema con acceso mínimo; asignar la app UIC COM y la cuenta oficial con los permisos mínimos requeridos y generar un token para la app con `instagram_basic` (lectura). No habilitar publicación, mensajes, anuncios ni finanzas. Si Meta exige una autorización adicional, verificación, rol de app, vinculación de página o revisión, detenerse y comprobar la exigencia antes de ampliar permisos. La configuración de inicio de sesión unificado no es por sí sola un token. También puede ser necesario completar el flujo de inicio de sesión con Facebook para empresas que indica Meta.
5. Identificar el ID numérico de la cuenta de Instagram de Graph API (no el ID de la app, del portfolio, de la página de Facebook ni el identificador de configuración). En Render → servicio web → **Environment** guardar:
   - `IG_USER_ID`: ID de la cuenta de Instagram de Graph a la que pertenece @uic_campana.
   - `IG_ACCESS_TOKEN`: token del usuario del sistema autorizado.
   Guardar cambios y desplegar nuevamente si Render lo solicita. La credencial permanece en Render, no en GitHub ni en el navegador. Nunca copiarla al chat, WhatsApp ni documentación.
6. Comprobar `/api/instagram`: debe indicar status live, account uic_campana y el número de publicaciones accesibles. Luego entrar a la web → UIC COM. Revisar primera y última publicación, varias imágenes de un carrusel, el texto y los enlaces oficiales. Los reels muestran la portada disponible y abren el vídeo original en Instagram. No se simula ningún contenido.
7. Si se ve pending, faltan variables. Si unavailable, comprobar configuración, cuenta, permisos y vigencia del token. El código nunca registra el token. Si stale, se muestra la última consulta exitosa con aviso, por un fallo temporal. Si Meta rechaza explícitamente la autorización o identifica una cuenta distinta, se retira el contenido en caché. No publicar el cambio al sitio oficial hasta superar la prueba real.

## 4. Operación habitual

Melina seguirá trabajando en Instagram con normalidad. El servidor lee la cuenta oficial mediante Graph API y recorre sus páginas de resultados. Renueva la instantánea completa aproximadamente cada cinco minutos mientras está activo; altas, ediciones y eliminaciones se reflejan en la siguiente consulta exitosa. La web presenta una publicación por vez, con flechas, fecha, texto completo y ampliación de imágenes. El total depende de lo que permita devolver Meta, no de un número fijo. No se requiere que Melina realice una segunda carga. La credencial de sistema sin caducidad programada puede ser revocada o perder acceso; entonces habrá que renovar autorización. No se utiliza el mecanismo de renovación del antiguo Instagram Login.

Cambios de la web: modificar los archivos de GitHub; Render desplegará main automáticamente. Cambios en Instagram: sin commit, sin entrar a Render, sin editar la web. La vista privada anterior no se sincroniza con este repositorio.

## 5. Verificación y mantenimiento técnico

Para probar localmente con Node 22–24 y tar: `npm run build`, `npm test`, `npm start` y abrir http://localhost:3000. No utilizar el HTML abierto con doble clic como instalación: los archivos se sirven por HTTP. Los archivos multimedia y documentos se conservan sin transformación desde la revisión anterior, salvo la separación en paquetes. Los PDFs permiten solicitudes parciales para los lectores del navegador.

Pruebas automatizadas: 416 publicaciones simuladas en varias páginas, altas/ediciones/bajas, carrusel, caché, acceso pendiente, rechazo de cuenta equivocada, revocación y URLs de paginación externas. El uso de la cuenta real no se ha verificado sin la vinculación y el token. La V0.2.2 fue instalada por Néstor en GitHub/Render. Esta revisión no se ha desplegado allí todavía.

Pruebas de correo: validación de tres áreas, otras actividades, adjuntos, modo desactivado, origen y CAPTCHA, destinatarios, acuse sin datos sensibles, errores de envío y límites de frecuencia. El proveedor está simulado en pruebas; no se enviaron correos reales.

Documentación de referencia:
- https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/
- https://developers.facebook.com/docs/graph-api/changelog/versions/
- https://render.com/docs/free
- https://render.com/docs/deploy-node-express-app
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://render.com/docs/outbound-connections
- https://resend.com/docs/api-reference/emails/send-email
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
