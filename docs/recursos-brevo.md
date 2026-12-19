# Biblioteca por correo

Las cuatro publicaciones usan el Worker power4-capture y el correo transaccional de Brevo. El Mapa POWER 4 conserva su solicitud después del test. Solo el Mapa usa la lista 15. La biblioteca no llama a contactos ni campañas.

## Prueba sin envíos

Con Node 24, ejecuta `npm ci`, `npm run test:backend` y `npm run test:map`. Para revisar el formulario, ejecuta `npm run preview:map` y abre [Recursos](http://127.0.0.1:4344/recursos/#biblioteca). Usa únicamente direcciones @example.invalid. La vista local simula Turnstile, Brevo y D1. En CI se usa un marcador de prueba en lugar de documentos privados.

## Adjuntos del Worker

Guardar solo los cuatro originales en `.private/resources`, fuera de public y del control de versiones. No subirlos al repositorio público ni como artefactos de CI. El Worker accede a LIBRARY con rutas internas fijas, comprueba el SHA-256 y adjunta un solo PDF. Mantener `assets.run_worker_first=true` y comprobar que las rutas directas de los cuatro archivos devuelvan 404. Nunca publicar esta carpeta con un servidor estático.

| Archivo local | Fuente y control SHA-256 |
| --- | --- |
| `.private/resources/smart.pdf` | Objetivos SMART, 14 páginas. `74B98885148480962628DAE93ACBD88B8F1089FEE972FD5B1F8B568A5A612BEF` |
| `.private/resources/abundancia.pdf` | Los 4 pilares de la abundancia, 15 páginas. `98E14F4E163B97CEDF974CB41E75B5E9A4A11FF2B780A74D7B2DB9908F4F3CAE` |
| `.private/resources/kit.pdf` | JuanCa Power × Power Digital · Kit-de-marca-personal.pdf, 8 páginas. `BC2BA0FEC1C7934574A19E63A992F0A5A026B8E30564DE5E6B954DFE4BAE7D90` |
| `.private/resources/guia.pdf` | JuanCa Power × Power Digital · Contenido-que-conecta-Gratis.pdf, 7 páginas. `3B3051BACE9BBA3F9C69DF0F39803A371611D5E73D9981145D4F6F4B95DC01E9` |

La guía de Power Digital estuvo publicada. Cambiar el recorrido actual no revoca copias, cachés ni el historial Git. Mantener una copia privada de los archivos antes de retirar el entorno local.

## Activación por etapas

1. Comparar los hashes con `Get-FileHash .private/resources/*.pdf`. Validar el paquete mediante `npx wrangler deploy --config backend/wrangler.jsonc --dry-run`. Conservar una referencia a la versión activa y su configuración. No aplicar en producción los valores apagados del archivo de ejemplo sobre los servicios activos.
2. Aprobar el aviso de tratamiento y conservación aplicable a solicitudes y buzón. Configurar `RESOURCES_PRIVACY_VERSION=biblioteca-v1` y `RESOURCES_LEDGER_DAYS` según el plazo aprobado. Se conserva la autorización fechada, el recurso, el estado y huellas HMAC. No se guarda el PDF ni el nombre o correo en claro en D1. Asegurar la ejecución de la limpieza programada del Worker.
3. Mantener los secretos, permisos, orígenes, DB y configuración del Mapa y formularios existentes. Con autorización, probar el Worker con `RESOURCES_PDF_ENABLED=true`, `RESOURCES_CONTROLLED_TEST_ONLY=true`, fechas ISO UTC `RESOURCES_TEST_FROM` y `RESOURCES_TEST_UNTIL` separadas por un máximo de una hora y `RESOURCES_TEST_EMAILS` con el buzón autorizado y hola@juancapower.com separados por coma. Requiere PRIVACY_APPROVED y LIVE_SENDS_ENABLED activos, CAPTURE_ENABLED apagado y Turnstile con acción resource_pdf en el origen permitido.
4. Comprobar un PDF por recurso en el buzón de prueba, el aviso independiente al responsable y el remitente para responder. Un acuse de Brevo no demuestra recepción. Si la entrega es incierta, revisar el registro del proveedor antes de reenviar. Si el aviso es rechazado, reintentar con el mismo identificador y token nuevo dentro de diez minutos.
5. Tras validar y autorizar apertura, retirar la ventana de prueba y cambiar `RESOURCES_CONTROLLED_TEST_ONLY=false`. Antes de publicar el sitio, el workflow exige READY y la versión correcta en los cuatro endpoints. Si falla, se conserva el sitio publicado. Ante incidencias, deshabilitar solo RESOURCES_PDF_ENABLED, restaurar la versión anterior del Worker si procede y revertir el PR de la web. Revisar antes de restaurar la descarga pública anterior.
