# UIC Web — V0.3.3

Página web institucional de la Unión Industrial de Campana.
Actualización editorial y técnica: 31 de diciembre de 2026.

## Navegación V0.3.3

- Se elimina UIC COM como opción redundante en el menú principal, accesos móviles y pie. El monitor de Instagram permanece en Inicio, sin cambiar su contenido, posición ni autorización. Los enlaces guardados siguen funcionando.

## UIC CE Universal — V0.3.2

- Una única pantalla institucional con acceso a Universal para todos los dispositivos. Los enlaces históricos de Windows y celular redirigen a Universal.
- El instalador independiente deja de ofrecerse. La web incluye los pasos para generar el código UICREQ1 y activar la clave UICLIC1, con mensaje editable y envío manual a Secretaría UIC (Majo). No se modifica la aplicación Universal.

## Monitor UIC COM — V0.3.1

- Monitor de solo lectura integrado en la portada; imagen completa, flechas, contador y descripción desplazable.
- Consulta al hacerse visible, sin polling. Primera consulta posicionada en la publicación más reciente.
- Acceso directo vía Instagram Login profesional (IG_AUTH_MODE=instagram), token privado en Render e identificación de @uic_campana; se conserva el modo Facebook anterior.
- Pendiente de autorización real en Meta; no se guardan contraseñas.
- El monitor UIC COM se conserva en la portada.

## Actualización editorial V0.3.0

- Se incorporó **UIC y RED SUMMA – Plan de Acción 2027**, publicada el 30/12/2026 en el portal institucional original (ID 16537). Incluye texto completo, formato editorial y fotografía original de 1000 × 600, conservada localmente.
- Las publicaciones se conservan en orden cronológico inverso, con la más reciente al comienzo.
- Catálogo: 906 publicaciones (702 del respaldo y 204 del portal oficial); 164 corresponden a 2026.
- Comparación realizada el 31/12/2026 contra las 20 noticias visibles en la portada y las 10 del RSS oficial.
- Revisión V0.3.3 unificada en interfaz, pie, acceso UIC CE, servidor, package.json y esta documentación.

## Archivo documental e infraestructura

- 10 imágenes de portada, 328 imágenes de publicaciones y 69 PDF locales verificados contra el manifiesto SHA-256.
- 371 copias de consulta adicionales: 312 originales y 59 optimizadas. Total inventariado: 444 PDF; 440 disponibles localmente y 4 pendientes de recuperación.
- Render y GitHub: Node.js 22–24. Build: `npm run build`; inicio: `npm start`; health check: `/healthz`.
- Se mantiene la integración de Contacto y Asociate con el relay autenticado de Beneficios UIC y correo de destino altasocio@uic-campana.com.ar. No se añaden servicios externos ni se modifican sus variables de entorno. Verificación de envío real pendiente.
- Se conserva la URL configurada de UIC CE Universal; no se requiere instalador Windows.

## Instalación del parche

Aplicar sobre V0.3.0 a V0.3.2. Extraer una vez el ZIP y subir el contenido de su carpeta raíz a la rama `main`, respetando la subcarpeta `tests/`. No subir el ZIP ni eliminar archivos existentes. No usar GitHub Desktop. Confirmar el nuevo deploy en Render. Preservar las variables y credenciales actuales.

Sitio de revisión: https://uic-campana-web.onrender.com
Portal original de referencia: https://uic-campana.com.ar/

No se incluye material privado de credenciales. No se ha desplegado este parche automáticamente.
