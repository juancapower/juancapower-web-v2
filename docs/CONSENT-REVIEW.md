# JUA-69 y JUA-37 · Revisión antes de activar medición

El despliegue de producción sigue sin recibir las variables de activación. Hasta obtener la revisión del responsable se conserva el aviso de proveedores desactivados en la política, sin pedir permisos para una medición inexistente.

## Vista previa aislada

Ejecuta `npm run build:legal-preview` y después `node backend/preview-server.mjs`. Abre http://127.0.0.1:4323/juancapower-web-v2/ en una ventana privada. Para automatizar la comprobación, detén el servidor y ejecuta `npm run test:legal`. Las solicitudes de medición de la simulación se dirigen a rutas locales. Los dobles de prueba registran el intento sin comunicarse con los proveedores.

- Inicio, Coaching, Comunidad, Conversaciones y Sobre mí admiten opt-in. Sin parámetros, fragmentos ni campos de recogida de datos.
- En las demás páginas se puede revisar y retirar permisos desde el pie. Nunca se miden Mapa, Recursos, Agenda, Contacto, Speaker, Libro o documentos legales.
- Por defecto no se activa ninguna categoría. La preferencia local de aceptar o rechazar caduca a los 90 días. Cambiar la versión invalida las elecciones previas. El aviso de prueba no autoriza producción.
- Las autorizaciones del Mapa, solicitudes y comunicaciones comerciales son independientes. El objeto de preferencias solo contiene versión, instante y dos valores booleanos. No acredita por sí solo un registro histórico de consentimientos.

## Pendientes antes de cualquier publicación

1. Verificar con los contratos vigentes los destinatarios, ubicación, transferencias, garantías, plazos de conservación y cookies efectivas de cada proveedor. Los 90 días solo describen la elección del visitante en este navegador. Revisar si corresponde actualizar la inscripción y cómo acreditar el consentimiento. Consultar el [Reglamento de la Ley 29733, arts. 4 a 6 y 10](https://cdn.www.gob.pe/uploads/document/file/7568330/6426760-decreto-supremo-n-016-2024-jus-reglamento-de-la-ley-n-29733-ley-de-proteccion-de-datos-personales-publicado-nov-2024.pdf#page=6).
2. Revisar el texto aprobado en Privacidad y Cookies. Confirmar la configuración de los proveedores sin coincidencia avanzada ni eventos automáticos de formularios. Preparar una revisión independiente del workflow para pasar al build `TRACKING_PRIVACY_DISCLOSURE` con el texto aprobado, `PUBLIC_CONSENT_VERSION=cookies-2026-12-v1` y `TRACKING_LEGAL_APPROVED=1`. No se han agregado al workflow en esta revisión.
3. Tras autorización, comprobar en el dominio canónico con navegadores limpios que solo se registre una visita por proveedor aceptado. Verificar rechazo, retirada, navegación, recarga, dos pestañas y exclusiones en la red del navegador y en los paneles de los proveedores. No utilizar datos de participantes.
4. Para detener nuevas cargas, retirar el indicador de aprobación, reconstruir, publicar y verificar la ausencia del gestor y de solicitudes a proveedores en una sesión nueva. No reutilizar la versión si cambian los fines.
