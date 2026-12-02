# SOSBI UNAM · Página y administración

Se conserva la distribución y la identidad de la página original. El contenido inicial de las diez páginas está en `data/site-content.json`; las páginas conservan su contenido HTML como respaldo si el servicio de Google no responde.

## Vista previa

Con Node.js instalado, desde esta carpeta ejecuta `node tools/preview.cjs`. Abre `http://127.0.0.1:4173/` para la página y `http://127.0.0.1:4173/admin/` para el panel de prueba. En este último, los cambios se guardan en el navegador y no modifican la página pública. No uses esta vista para gestionar publicaciones reales.

## Instalar Apps Script

1. Crea una hoja de cálculo de Google para la administración. Abre **Extensiones → Apps Script**.
2. Copia `apps-script/Code.gs` en el archivo de código. Crea dos archivos HTML llamados **Admin** y **Seed** y copia el contenido completo de los archivos del mismo nombre. En Configuración del proyecto, muestra el manifiesto `appsscript.json` y sustituye su contenido por el archivo preparado.
3. Guarda el proyecto y ejecuta **instalarSOSBI**. Google pedirá autorización para usar la hoja, gestionar los archivos de imágenes y versiones, y reconocer la cuenta de edición. Revisa y autoriza desde la cuenta que administrará SOSBI. La instalación se hace una sola vez y no reemplaza hojas con datos existentes.
4. Regresa a la hoja y recárgala. Abre **SOSBI · Página web → Abrir panel**. El equipo gestiona el contenido desde ese formulario; no necesita editar celdas.
5. Implementa el proyecto como **Aplicación web**, ejecutada por la cuenta propietaria y con lectura pública. El endpoint público se usa únicamente con `?api=content`; no hay operaciones HTTP de escritura. Copia la URL que termina en `/exec` en `publicEndpoint`, dentro de `js/site-config.js`, y publica esos archivos en GitHub Pages.
6. Comprueba que `/exec?api=content` devuelve JSON al abrirlo sin iniciar sesión. Comprueba después una publicación y su restauración desde el panel con una cuenta autorizada.

El panel se abre desde la hoja porque Google puede no proporcionar la identidad de visitantes en una aplicación web ejecutada por su propietario. Si se desea un enlace web directo al panel, crea una segunda implementación ejecutada por **el usuario que accede** y restringida a cuentas de Google; comparte la hoja y la carpeta de administración únicamente con los editores correspondientes. No pongas esa URL en `publicEndpoint`.

## Equipo y ajustes

En las propiedades del proyecto:

- `SOSBI_EDITORS`: correos autorizados, separados por comas. La instalación añade la cuenta instaladora. Comparte también la hoja y la carpeta con los editores que vayas a agregar.
- `SOSBI_SITE_URL`: dirección pública del sitio, terminada en `/`; se usa en la vista previa de las imágenes originales.
- Las demás propiedades se generan en la instalación y no deben cambiarse manualmente.

Las pestañas **Publicar**, **Publicaciones** e **Historial** permiten guardar borradores; publicar, editar, ocultar y eliminar; cambiar el orden; programar aparición y retiro; subir imágenes; y recuperar una publicación, una sección o todo el sitio. La vista previa permite revisar el contenido antes de guardar. Mesa directiva y coordinaciones leen los mismos nombres, cargos y fotografías.

Las fechas del formulario usan la hora del dispositivo; se guardan como instantes UTC. El historial muestra hora de Ciudad de México. Las páginas abiertas consultan el contenido cada minuto, por lo que una programación puede tardar hasta un minuto en aparecer o retirarse.

Las imágenes JPG, PNG, WebP y GIF tienen un límite de 4 MB. Solo las imágenes subidas para la página se hacen accesibles por enlace. Los respaldos de versiones quedan privados en Drive. Si la organización impide compartir imágenes públicamente, la carga mostrará un error; no se publicará una referencia sin confirmar.

## Recuperación

Cada modificación guarda la versión anterior completa en Drive y registra versión, fecha, cuenta y acción. **Historial → Restaurar** recupera un elemento, una sección o todo el sitio. Restaurar genera a su vez un respaldo. Las últimas 100 entradas aparecen en el panel; la hoja conserva el historial completo.

Si dos personas editan simultáneamente, se rechaza el guardado basado en una versión antigua. Actualiza el panel y vuelve a aplicar el cambio. Si un guardado falla después de crear el respaldo, recarga el panel y revisa la publicación y su historial antes de repetirlo.

## Validación

`node tools/check-cms.cjs` verifica con servicios de Google simulados los permisos, conflictos de versión, borradores, programación, restauración, enlaces e imágenes. `node tools/check-site.cjs` requiere Playwright y Chrome y verifica páginas, tamaños de pantalla y flujos del panel. Estas pruebas no sustituyen la autorización ni la comprobación final de una implementación real de Google.

El formulario de contacto conserva FormSubmit. Una prueba real de envío debe hacerse expresamente durante la activación; la validación automatizada no envía correos.
