# Mapa POWER 4 por correo

La variante de 12 preguntas usa el formulario de Astro y las API de Brevo a través de `power4-capture`. El cuestionario de 16 preguntas y su captación histórica permanecen desactivados. El sitio conserva el flujo anterior hasta activar la nueva variante.

## Revisión sin datos reales

- Con Node 24, ejecutar `npm run preview:map` y abrir [la vista local](http://127.0.0.1:4344/test-power4/). Probar con un nombre ficticio y un correo @example.invalid. El código se muestra únicamente en este simulador. La base es temporal y el transporte simulado no llama a Cloudflare ni a Brevo.
- Ejecutar `npm run test:backend` y `npm run test:map`. Si se utiliza Chrome ya instalado en Windows, establecer `$env:MAP_CHROME='1'` antes de la segunda orden.
- Para revisar el PDF con datos de ejemplo, ejecutar desde la raíz:

```powershell
node --input-type=module -e "import {mapPdf} from './backend/map-pdf.mjs';import {writeFileSync} from 'node:fs';writeFileSync('Mapa-demo.pdf',Buffer.from(mapPdf('Valeria',[13,11,7,10]),'base64'))"
```

La fuente Plus Jakarta Sans y la imagen local se empaquetan fuera del navegador. El procedimiento opcional de regeneración está en `scripts/map-assets.py`. No almacenar ejemplos con datos de clientes en el repositorio.

## Datos y controles

1. Tras 12 respuestas se calculan en el navegador cuatro sumas de 3 a 15 y se eliminan las respuestas del formulario. La página no dibuja resultados. La agenda es independiente.
2. `/v1/map/code` requiere el aviso vigente, permiso explícito, Turnstile con acción `map_pdf` y origen autorizado. Genera un código de seis dígitos vinculado a la solicitud, correo y nombre. Caduca en diez minutos y admite cinco intentos. Se limita por IP y correo.
3. `/v1/map/report` exige el código y cuatro sumas. Solo después de verificarlo, [Brevo Contacts](https://developers.brevo.com/docs/synchronise-contact-lists) registra el correo y `POWER4_NAME` en la lista 15. No se añade a la lista 16 ni se modifican las preferencias de publicidad. Se actualiza el atributo dedicado si el contacto ya existe.
4. El Worker crea el PDF en memoria y solicita [dos envíos transaccionales](https://developers.brevo.com/reference/send-transac-email), uno por destinatario. La copia privada va a hola@juancapower.com e incluye los datos de contacto en el mensaje. Los totales viajan en el adjunto, nunca como atributos del CRM. Los PDF no se alojan en Pages. La aceptación por el proveedor no acredita llegada al buzón.
5. D1 reutiliza `nonces`, `limits` y `requests`. Guarda HMAC, constancia y estado, sin cuerpo, informe ni puntajes legibles. Los estados `review_*` o `sending_*` persistentes requieren revisar el historial de Brevo antes de reenviar. Si Brevo rechaza una copia se puede reintentar en la misma sesión sin repetir los pasos ya confirmados.

## Antes de habilitar

- Validar privacidad, conservación y borrado en CRM, correo, registros del proveedor y D1. Confirmar la ejecución de la limpieza programada del Worker. El plazo de D1 se define con `MAP_LEDGER_DAYS`. El aviso aprobado para la web se configura en `MAP_RETENTION_NOTICE`. Ninguno tiene valor por defecto.
- Verificar en la cuenta JuanCa Power la lista 15, el atributo de texto `POWER4_NAME`, permisos de Contactos y Emails transaccionales y los disparadores de automatizaciones. Comprobar que la bienvenida de Ikigai no se ejecuta al entrar en la lista 15.
- Desplegar solo tras autorización. Conservar los valores efectivos del Worker para Speaker y Orientación, los secretos y DB. El archivo de ejemplo deja todos los canales apagados. Nunca desplegar sobre la configuración activa usando esos valores por defecto. Mantener `CAPTURE_ENABLED=false`. El flujo exige `BREVO_LIST_ID=15`, `MAP_PRIVACY_VERSION=mapa-pdf-v1`, los días aprobados y las autorizaciones compartidas de privacidad y envío.
- Para la prueba autorizada habilitar `MAP_PDF_ENABLED=true` solo en el Worker con `MAP_CONTROLLED_TEST_ONLY=true`, `MAP_TEST_FROM` y `MAP_TEST_UNTIL` en UTC (máximo una hora), y `MAP_TEST_EMAILS` con las dos direcciones autorizadas separadas por coma. Probar desde el origen autorizado con Turnstile real. Esperar un código, dos PDF idénticos, un contacto en la lista correcta y ningún otro mensaje. Revisar registros y desactivar la bandera específica del Mapa al cerrar la ventana.
- Tras aprobar, usar `MAP_CONTROLLED_TEST_ONLY=false` y `MAP_PDF_ENABLED=true` en el Worker. Solo entonces activar `MAP_PDF_ENABLED=1` en GitHub Actions. El workflow exige el aviso y verifica que el servicio esté listo con la versión correcta. Confirmar el formulario y la agenda en el sitio publicado.
- Para revertir, desactivar `MAP_PDF_ENABLED` en el Worker y recompilar Pages sin la variable de GitHub. Esto devuelve el Mapa local y mantiene los dos formularios existentes.
