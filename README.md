# Unión Industrial de Campana — UIC Web V0.2.2
**Revisión de despliegue — 29 de diciembre de 2026**

Esta revisión reemplaza V0.2.1. Contiene la web institucional, su archivo histórico (905 publicaciones), las imágenes y PDF locales, y UIC COM conectado a un servidor Node.js preparado para lectura de la cuenta oficial @uic_campana. No requiere bases de datos, Supabase, otro login OAuth ni realizar cargas manuales de Instagram. No incluye ninguna credencial.

## 1. GitHub (código fuente)

1. Descargar y descomprimir `UIC_Web_V0.2.2_GitHub_Render.zip`. No subir el ZIP entero.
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

Pruebas automatizadas: 416 publicaciones simuladas en varias páginas, altas/ediciones/bajas, carrusel, caché, acceso pendiente, rechazo de cuenta equivocada, revocación y URLs de paginación externas. El uso de la cuenta real no se ha verificado sin la vinculación y el token. No hay despliegue real en GitHub/Render aún.

Documentación de referencia:
- https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/
- https://developers.facebook.com/docs/graph-api/changelog/versions/
- https://render.com/docs/free
- https://render.com/docs/deploy-node-express-app
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
