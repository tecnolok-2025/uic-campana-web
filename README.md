# UIC Web — V0.3.1

Página web institucional de la Unión Industrial de Campana.
Actualización editorial y técnica: 31 de diciembre de 2026.

## Monitor UIC COM — V0.3.1

- Monitor de solo lectura integrado en la portada; imagen completa, flechas, contador y descripción desplazable.
- Consulta al hacerse visible, sin polling. Primera consulta posicionada en la publicación más reciente.
- Acceso directo vía Instagram Login profesional (IG_AUTH_MODE=instagram), token privado en Render e identificación de @uic_campana; se conserva el modo Facebook anterior.
- Pendiente de autorización real en Meta; no se guardan contraseñas.
- Los accesos UIC COM del menú llevan al monitor en la portada.

## Actualización editorial V0.3.0

- Se incorporó **UIC y RED SUMMA – Plan de Acción 2027**, publicada el 30/12/2026 en el portal institucional original (ID 16537). Incluye texto completo, formato editorial y fotografía original de 1000 × 600, conservada localmente.
- Las publicaciones se conservan en orden cronológico inverso, con la más reciente al comienzo.
- Catálogo: 906 publicaciones (702 del respaldo y 204 del portal oficial); 164 corresponden a 2026.
- Comparación realizada el 31/12/2026 contra las 20 noticias visibles en la portada y las 10 del RSS oficial.
- Revisión V0.3.1 unificada en interfaz, pie, selector UIC CE, servidor, package.json y esta documentación.

## Archivo documental e infraestructura

- 10 imágenes de portada, 328 imágenes de publicaciones y 69 PDF locales verificados contra el manifiesto SHA-256.
- 371 copias de consulta adicionales: 312 originales y 59 optimizadas. Total inventariado: 444 PDF; 440 disponibles localmente y 4 pendientes de recuperación.
- Render y GitHub: Node.js 22–24. Build: `npm run build`; inicio: `npm start`; health check: `/healthz`.
- Se mantiene la integración de Contacto y Asociate con el relay autenticado de Beneficios UIC y correo de destino altasocio@uic-campana.com.ar. No se añaden servicios externos ni se modifican sus variables de entorno. Verificación de envío real pendiente.
- Se conserva la selección de acceso a UIC CE para Windows y móvil, sujeta a configuración de sus enlaces.

## Instalación del parche

Aplicar sobre la V0.3.0 desplegada. Extraer una vez el ZIP y subir el contenido de su carpeta raíz a la rama `main`, respetando la subcarpeta `tests/`. No subir el ZIP ni eliminar archivos existentes. No usar GitHub Desktop. Confirmar el nuevo deploy en Render. Preservar las variables y credenciales actuales.

Sitio de revisión: https://uic-campana-web.onrender.com
Portal original de referencia: https://uic-campana.com.ar/

No se incluye material privado de credenciales. No se ha desplegado este parche automáticamente.
