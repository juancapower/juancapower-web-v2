# JUA-69 y JUA-37 · Revisión antes de activar medición

El despliegue recibe la versión y la información de transferencias desde production.yml. Solo permite medición si la variable de repositorio TRACKING_LEGAL_APPROVED vale 1, el origen es el canónico y el visitante ha aceptado la categoría correspondiente. Sin esa variable la política indica que los proveedores están desactivados.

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

## Controles de publicación y retirada

1. La decisión afirmativa por categoría comprende la transferencia internacional indicada en el aviso. Revisar el [artículo 15.7 de la Ley 29733](https://www.smv.gob.pe/ConsultasP8/temp/Ley%20N.%C2%B0%2029733.%20Ley%20de%20protecci%C3%B3n%20de%20datos%20personales%20%28Actualizado%20Dic.%202024%29.pdf#page=10) y el [Reglamento, arts. 4 a 6, 9, 10 y 18 a 21](https://www.sat.gob.pe/TransparenciaV3/Portals/0/Docs/NormasOtrasEntidades/DecretoSupremo016-2024-JUS_ReglamentoLey29733_LeyProteccionDatosPersonales.pdf#page=13). El responsable debe conservar por versión el texto, pruebas de bloqueo, capturas y fecha del despliegue. La elección local tiene fecha y versión pero no puede reconstruirse si se borra el almacenamiento.
2. Verificar el identificador de cada proveedor y mantener apagados los datos ampliados de productos, la coincidencia avanzada y los eventos automáticos de Meta. Sin formularios, parámetros de usuario ni audiencias configuradas por el sitio. El consentimiento para medición no autoriza envíos comerciales.
3. Tras autorización, comprobar en el dominio canónico con navegadores limpios que solo se registre una visita por proveedor aceptado. Verificar rechazo, retirada, navegación, recarga, dos pestañas y exclusiones en la red del navegador y en los paneles de los proveedores. No utilizar datos de participantes.
4. Para detener nuevas cargas, fijar TRACKING_LEGAL_APPROVED en 0, ejecutar Publish lean production en main y verificar la ausencia del gestor y de solicitudes a proveedores en una sesión nueva. No reutilizar la versión si cambian los fines.
