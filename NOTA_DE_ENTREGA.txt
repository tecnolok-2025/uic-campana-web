# UIC Web — V0.2.8
Distribución integral de la base recuperada V0.2.4 con archivo documental y revisión visible.

## Contenido
- 10 imágenes de portada, 327 imágenes de publicaciones y 69 PDF locales, verificados contra el manifiesto original.
- 371 copias de consulta recuperadas, de las cuales 312 son originales y 59 optimizadas. Los documentos se conservan en los lotes de contenido, con verificación SHA-256 y reconstrucción automática durante el build.
- Cuatro documentos pendientes de recuperación, identificados en el catálogo. Total inventariado: 444; disponibles localmente: 440.

## Instalación
Extraer el ZIP una sola vez. La carpeta UIC_Web_V0.2.8 es la raíz del proyecto; sus archivos y subcarpetas constituyen el contenido a publicar en el repositorio. No subir el ZIP como archivo único al repositorio.
Requisitos: Node.js 22–24. Ejecutar npm test, npm run build y npm start para probar localmente. En Render: build npm run build, start npm start, health check /healthz.
No sustituir ni borrar el repositorio actual sin una copia de seguridad y una comparación con la versión desplegada. Preservar variables de entorno existentes. Instagram y contacto requieren las credenciales correspondientes; no se incluyen secretos en el ZIP.

## Alcance
No se pudo verificar una base V0.2.5 ni las modificaciones posteriores externas a la base recuperada. Esta distribución no certifica funcionalidades no presentes en los archivos recibidos ni el funcionamiento de servicios externos en producción.
