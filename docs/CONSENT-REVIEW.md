# JUA-69 y JUA-37 · Revisión antes de activar medición

El despliegue de producción sigue sin recibir las variables de activación. Hasta obtener la revisión del responsable se conserva el aviso de proveedores desactivados en la política, sin pedir permisos para una medición inexistente.

## Vista previa aislada

Ejecuta `npm run build:legal-preview` y después `node backend/preview-server.mjs`. Abre http://127.0.0.1:4323/juancapower-web-v2/ en una ventana privada. Para automatizar la comprobación, detén el servidor y ejecuta `npm run test:legal`. Las solicitudes de medición de la simulación se dirigen a rutas locales. Los dobles de prueba registran el intento sin comunicarse con los proveedores.

- Inicio, Coaching, Comunidad, Conversaciones y Sobre mí admiten opt-in. Sin parámetros, fragmentos ni campos de recogida de datos.
- En las demás páginas se puede revisar y retirar permisos desde el pie. Nunca se miden Mapa, Recursos, Agenda, Contacto, Speaker, Libro o documentos legales.
- Por defecto no se activa ninguna categoría. La preferencia local de aceptar o rechazar caduca a los 90 días. Cambiar la versión invalida las elecciones previas. El aviso de prueba no autoriza producción.
- Las autorizaciones del Mapa, solicitudes y comunicaciones comerciales son independientes. El objeto de preferencias solo contiene versión, instante y dos valores booleanos. No acredita por sí solo un registro histórico de consentimientos.

## Revisión del 17 de diciembre de 2026

Se verificaron en la modificación del banco de usuarios web las dos finalidades independientes, los dos destinatarios adicionales y la exclusión de formularios, datos de contacto y resultados del Mapa. El alcance de medición se limita a JuanCa Power. Los justificantes se conservan fuera del repositorio.

La vista de prueba distingue la preferencia local de 90 días, el límite de 36 horas para la IP identificable del rastreador de [Metricool](https://metricool.com/legal-terms/) y el máximo de dos años para los datos de eventos según las [condiciones de Meta](https://www.facebook.com/legal/technology_terms). La aprobación del alcance de medición no sustituye la elección individual de cada visitante.

Si el navegador comunica una ruta interna excluida, una dirección con parámetros o una ruta externa detallada como procedencia, se omite la medición de la visita de destino. El servidor de prueba simula ambos proveedores. La validación de los paneles reales es independiente.

## Pendientes antes de activar la medición

1. Contrastar los contratos vigentes y las garantías de transferencia con los destinos declarados. Documentar cómo acreditar la decisión de cada visitante y comprobar qué cookies se crean. Consultar el [Reglamento de la Ley 29733, arts. 4 a 6, 9, 10 y 18 a 21](https://www.sat.gob.pe/TransparenciaV3/Portals/0/Docs/NormasOtrasEntidades/DecretoSupremo016-2024-JUS_ReglamentoLey29733_LeyProteccionDatosPersonales.pdf#page=13).
2. Revisar el texto aprobado en Privacidad y Cookies. Confirmar la configuración de los proveedores sin coincidencia avanzada ni eventos automáticos de formularios. Preparar una revisión independiente del workflow para pasar al build `TRACKING_PRIVACY_DISCLOSURE` con el texto aprobado, `PUBLIC_CONSENT_VERSION=cookies-2026-12-v1` y `TRACKING_LEGAL_APPROVED=1`. No se han agregado al workflow en esta revisión.
3. Tras autorización, comprobar en el dominio canónico con navegadores limpios que solo se registre una visita por proveedor aceptado. Verificar rechazo, retirada, navegación, recarga, dos pestañas y exclusiones en la red del navegador y en los paneles de los proveedores. No utilizar datos de participantes.
4. Para detener nuevas cargas, retirar el indicador de aprobación, reconstruir, publicar y verificar la ausencia del gestor y de solicitudes a proveedores en una sesión nueva. No reutilizar la versión si cambian los fines.
