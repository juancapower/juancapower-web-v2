# Mantenimiento de GitHub Actions · JUA-72

Revisión del 16 de diciembre de 2026 sobre `b8aee56`. Los avisos de [validación](https://github.com/juancapower/juancapower-web-v2/actions/runs/49971773244) señalaban upload-artifact v4. En [producción](https://github.com/juancapower/juancapower-web-v2/actions/runs/49971773112) figuraban su copia interna ea165f8 y deploy-pages v4. El Node del proyecto ya era 24.

## Controles

- Se verificaron los manifiestos oficiales. [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/blob/v7.0.2/action.yml) y [deploy-pages v5.0.1](https://github.com/actions/deploy-pages/blob/v5.0.1/action.yml) declaran Node 24. [upload-pages-artifact v5.0.0](https://github.com/actions/upload-pages-artifact/blob/v5.0.0/action.yml) usa internamente upload-artifact v7.0.0 con Node 24. El productor y el consumidor de Pages comparten el nombre predeterminado github-pages.
- Los PR se ejecutan con lectura de contenido, sin credenciales Git persistentes, sin secretos de producción ni pull_request_target. Se ensaya el empaquetado de dist con valores sintéticos bajo el nombre pages-rehearsal, un día de retención y sin permiso para desplegar.
- Producción requiere main, valida el dominio, los servicios activos, el Libro y el build. Solo el trabajo de despliegue tiene escritura en Pages e identidad OIDC. El token de consulta del dominio se limita a ese paso. Las acciones se fijan por [SHA completo](https://docs.github.com/en/actions/reference/security/secure-use). La caché de npm queda desactivada en producción.
- [Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file) propondrá actualizaciones semanales de Actions y npm al incorporar la configuración en main. Las alertas de vulnerabilidades del repositorio estaban desactivadas al consultar la API. Se administran aparte en Settings → Advanced Security. No se habilitaron permisos adicionales ni fusión automática.

## Dependencias

Ejecutar `npm ci`, `npm audit`, `npm run check`, `npm run build`, `npm run check:static` y `npm run test:backend`. Antes había una alerta crítica y cinco moderadas. El cambio a Astro 7.5.2, Vite 8.4.4 y semver 7.8.6 elimina la [crítica del servidor de desarrollo](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) y corrige los avisos directos de Astro y semver. GitHub Pages publica archivos estáticos. Mantener el servidor de desarrollo en localhost.

Quedan cuatro entradas moderadas de una misma cadena Astro → SVGO → css-select → css-what. El riesgo está en procesar selectores no confiables durante la construcción. No incorporar SVG externos sin revisar. Repetir la auditoría cuando SVGO admita css-what corregido. No forzar el retroceso a Astro 5 que propone npm.

## Comprobación tras aprobación y reversión

1. Exigir los tres controles de PR y verificar el artefacto de ensayo. Tras integrar, revisar los dos workflows del SHA de main y sus anotaciones. Comprobar HTTPS, portada, Agenda, Coaching, formularios y Libro sin enviar datos.
2. Si falla la publicación, conservar la última versión válida. Si la versión publicada presenta una regresión, crear una rama desde main y ejecutar `git revert <SHA-del-squash-de-JUA-72>`. Revisar el PR de reversión, integrarlo y comprobar el nuevo despliegue automático. No modificar DNS, el dominio ni los controles de disponibilidad. La reversión también recuperaría las dependencias antiguas.
