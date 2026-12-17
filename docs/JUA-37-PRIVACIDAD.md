# JUA-37 · Privacidad y atención de solicitudes

Revisión técnica del 16/12/2026. Las pruebas se ejecutan con cuentas sintéticas y una base SQLite en memoria. Esta guía no acredita inscripción, conformidad jurídica ni borrado en los servicios reales.

## Inventario y evidencias pendientes

| Finalidad | Datos y destino | Comprobación operativa |
| --- | --- | --- |
| Visita | GitHub Pages sirve contenido. Cloudinary recibe conexiones al cargar medios. La pestaña recuerda la bienvenida en sessionStorage. | En producción lean, sin Meta Pixel, Metricool ni TikTok Pixel. No mostrar un banner de opciones ficticias. |
| Agenda | El calendario integrado conecta con Google al entrar. Nombre, apellidos, correo y teléfono al reservar. Invitación y enlace de Meet por correo. | El aviso contempla hasta 12 meses desde la cita. Revisar calendario, buzones y copias. |
| Mapa | Respuestas locales. Para el informe, autorización expresa, nombre, correo y cuatro totales. Brevo registra el contacto y entrega el PDF a solicitante y responsable. D1 guarda la referencia seudonimizada, el estado y la constancia, sin PDF ni totales en claro. | Sin contratación, hasta 12 meses desde la última interacción para contacto y copia, y hasta 365 días para constancia según el aviso publicado. Comprobar el valor efectivo de MAP_LEDGER_DAYS, la programación de limpieza y el último resultado. La función programada en código no demuestra su ejecución remota. |
| Recursos | Nombre, correo y recurso. Brevo entrega el PDF y notifica al responsable. Constancia en D1 por recurso. | Confirmar cobertura del plazo de consultas, RESOURCES_LEDGER_DAYS y borrado efectivo en buzones, registros y copias. No asignar el plazo del Mapa por analogía. |
| Contacto y Speaker | Datos de consulta o evento, Turnstile, entrega transaccional por Brevo y buzón del responsable. Contacto registra el correo para seguimiento. | Consultas sin contratación, hasta 12 meses desde la última interacción según el aviso. Comprobar eliminación por finalidad. Ningún alta comercial implícita. |
| Libro | Hoja cifrada en D1, copia al consumidor y notificación. | Separar del CRM. La política publicada prevé un mínimo de dos años. Verificar restricciones de conservación antes de suprimir. |

El responsable debe cotejar los bancos aplicables con sus constancias de registro, documentar proveedores, países, transferencias y garantías reales, revisar la base y la forma del consentimiento para los puntajes vinculados a una identidad y validar la conservación por finalidad con asesoría peruana. No inferir países o inscripciones por el nombre del proveedor. Referencias de la ANPD: [Reglamento](https://www.gob.pe/institucion/anpd/normas-legales/6554453-16-2024-jus), arts. 6, 8–10, 69 y 82–85, y [registro de bancos](https://www.gob.pe/institucion/anpd/pages/8060-inscribir-banco-de-datos-en-el-registro-nacional-de-proteccion-de-datos-personales).

## Retiro o supresión

1. Recibir el pedido en el canal oficial publicado en Privacidad. Distinguir retiro de una finalidad, oposición a publicidad, acceso y supresión. Registrar fecha y plazo aplicable. No exigir el PDF ni documentos de identidad por defecto. Verificar proporcionalmente al solicitante.
2. Ante una solicitud de supresión, bloquear el tratamiento afectado mientras se evalúa. Identificar por finalidad las listas, envíos pendientes, PDF en el buzón, registros del proveedor, calendario y constancias D1. No reintentar entregas ni importar registros bloqueados. No publicar correos, hashes, referencias, claves ni capturas de datos en Linear o GitHub.
3. Revisar las obligaciones de conservación. Distinguir quitar una membresía de borrar todo el contacto. No borrar una ficha compartida ni registros de otras finalidades. Conservar únicamente lo justificado y restringir su uso. Coordinar la actuación con los encargados y destinatarios cuando corresponda.
4. Verificar por una segunda lectura el alcance cumplido, elementos conservados y tratamiento de copias y restauraciones. Responder por un canal verificado indicando resultado, motivo de cualquier excepción y vías de reclamación. Conservar evidencia mínima y restringida.

## Prueba de cierre controlada

- Solicitar autorización específica para una identidad de prueba aislada y verificable. No reutilizar el contacto personal existente, incluso si suele usarse para reservas. Si hay coincidencias con otras listas o servicios, detener el ensayo.
- Comprobar el estado inicial y generar una única solicitud del Mapa. Verificar lista, dos entregas, constancia y ausencia de marketing. Iniciar el pedido de supresión y ejecutar el procedimiento anterior únicamente sobre las copias autorizadas. No borrar el correo del solicitante.
- Revisar nuevamente tras un ciclo de sincronización y limpieza. Acreditar que no se reinsertó la ficha sin nueva solicitud. Registrar solo fecha, rol responsable, canal, alcance, resultado y excepciones.
- En local, ejecutar `npm run test:backend`, `npm run build:legal-preview` y `npm run test:legal`. La prueba de caducidad usa una base efímera. El rechazo de una solicitud sin permiso no equivale a tramitar el retiro de una autorización previa. El consentimiento de cookies se ensaya con redes simuladas. Para comprobar staging normal, volver a ejecutar `npm run build` antes de `npm run check:static`.
