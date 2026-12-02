# SOSBI UNAM · Sitio y editor de contenido

La página conserva su distribución, tarjetas y colores. El contenido inicial está precargado en `data/site-content.json`; el HTML también conserva una versión de respaldo para cuando no carga el servicio de Google. El estado de cada punto de la auditoría está en [AUDITORIA_ESTADO.md](AUDITORIA_ESTADO.md).

## Hoja de administración

La cuenta propietaria es `sosbi.unam@gmail.com`. La hoja es [SOSBI — Administración de la página web](https://docs.google.com/spreadsheets/d/1ufCO5z25BDxGPBrCJtqL6dvChQXG6ANVTwc_0526zwA/edit).

| Pestaña | Contenido |
| --- | --- |
| Eventos | Tipo, título, resumen, información adicional, ubicación, inicio, término, imagen y registro |
| Anuncios | Categoría, título, descripción, fecha visible, imagen, destino y orden |
| Proyectos en desarrollo | Nombre, imagen, etiquetas, descripción, contexto, avances, etapa y porcentaje |
| Programas activos | Tipo, nombre, propósito, fase, avances e imagen |
| Próximos lanzamientos | Nombre, imagen, descripción y fecha o mensaje |
| Cursos | Flyers y orden; en J2:L2, nombre del bloque, mensaje y fecha de próxima edición |
| Mesa directiva | ID del cargo, nombre, cargo, fotografía y enlace profesional |
| Contacto | Los dos teléfonos, compartidos por todas las páginas |
| Historial | Versiones, fecha, responsable, acción y copia recuperable |

Las columnas **Mostrar** y **Estado editorial** indican qué se incluirá en la próxima publicación. Editar celdas o guardar en el panel modifica el borrador; no cambia la página pública. La pestaña antigua **Edición cursos** queda oculta como respaldo: los valores activos se editan una sola vez en **Cursos**. **Secciones adicionales**, oculta, conserva los demás textos originales; pueden editarse desde el panel sin trabajar con JSON.

## Instalar Apps Script

1. Inicia sesión en Google como `sosbi.unam@gmail.com` y abre la hoja. Desde **Extensiones → Apps Script**, abre su proyecto vinculado.
2. Copia los archivos `apps-script/Code.gs` y `apps-script/Model.gs` a archivos de código del mismo nombre. Crea dos archivos HTML llamados **Admin** y **Seed**, con el contenido completo de `apps-script/Admin.html` y `apps-script/Seed.html`. Muestra el manifiesto en Configuración del proyecto y usa el archivo `apps-script/appsscript.json`.
3. Guarda y ejecuta **instalarSOSBI** desde la cuenta propietaria. Revisa la autorización que muestra Google. El proyecto utiliza la hoja, guarda imágenes y versiones en Drive, reconoce a los editores y crea un disparador diario. El instalador conserva las pestañas y datos existentes; si encuentra un historial anterior, guarda una copia antes de iniciar el nuevo registro.
4. Recarga la hoja y abre **SOSBI · Página web → Abrir editor y vista previa**. El equipo puede trabajar desde ese formulario sin editar celdas.
5. Implementa el proyecto como **Aplicación web**, ejecutado por la cuenta propietaria y con lectura pública. Copia su URL terminada en `/exec` a `publicEndpoint`, en `js/site-config.js`, y publica ese archivo en GitHub Pages. Comprueba que `/exec?api=content` devuelve JSON sin iniciar sesión.
6. Prueba desde el panel: editar → guardar → vista previa → publicar → restaurar a borrador → vista previa → publicar. Confirma que guardar o restaurar por sí solo no altera la página pública.

La conexión con Drive por sí sola no instala ni autoriza código vinculado a una hoja. Hasta completar estos pasos, la página usa el contenido inicial y `/admin/` funciona únicamente como simulación.

El panel real se abre desde la hoja porque Google puede no revelar la identidad del visitante en una aplicación web ejecutada por su propietario. Para un enlace directo, se puede crear una segunda implementación ejecutada por **el usuario que accede**, con cuentas autorizadas y acceso a la hoja y la carpeta. No uses ese enlace de edición como endpoint público.

## Editar, revisar y publicar

**Guardar cambios** prepara el elemento para la próxima versión. **Guardar sin incluir** conserva un elemento en borrador. Desde Publicaciones se puede editar, ocultar, eliminar o cambiar el orden. El botón **Vista previa de cambios** muestra la página completa en sus distintos apartados. Solo después se habilita **Publicar cambios**.

El servidor comprueba que la vista previa corresponde al borrador actual. Si alguien modifica una pestaña o guarda desde otro panel, se debe actualizar y revisar de nuevo. La versión pública se guarda en un archivo independiente: una edición a medias o una restauración no se publica accidentalmente.

Los editores autorizados se configuran en `SOSBI_EDITORS`, separados por comas, además de compartir con ellos la hoja y la carpeta de administración. `SOSBI_SITE_URL` debe contener la dirección del sitio terminada en `/`. Los identificadores de cargos y registros fijos se conservan para mantener la relación con las páginas.

Las imágenes admiten JPG, PNG, WebP y GIF de hasta 4 MB. Solo las imágenes elegidas para publicar se comparten por enlace. Los respaldos permanecen privados. El correo de contacto es fijo: `sosbi.unam@gmail.com`.

## Eventos y anuncios

Los eventos se clasifican por su **fecha de término**, usando días naturales en **Ciudad de México**. Desde el día siguiente al término se muestran como **Finalizado** en próximos. Al llegar a la fecha de término más 14 días, pasan a recientes. Se muestran los seis más recientes, ordenados por término descendente; los demás siguen disponibles en **Consultar eventos anteriores**. Si no hay próximos, se muestra **“Próximamente tendremos nuevos eventos. ¡Mantente atento!”**.

El instalador crea una revisión diaria a las 03:00 de Ciudad de México. Solo la cuenta instaladora puede crearla, para evitar duplicados. Esta revisión reclasifica la versión ya publicada; nunca publica cambios en borrador. La página aplica la misma regla al cargar y al actualizarse, incluso si el disparador se retrasa.

Los anuncios son independientes de los eventos. Sus cuatro categorías son **Novedad**, **Proyecto**, **Curso** y **Evento**, con sus colores correspondientes. No se agregó una categoría Concurso sin confirmación.

Las programaciones del formulario usan la hora del dispositivo y se guardan en UTC. Las páginas consultan el contenido cada minuto, por lo que un cambio de horario puede tardar hasta un minuto en verse. El historial muestra hora de Ciudad de México.

## Historial y recuperación

Se guarda una copia antes de guardar, eliminar, reordenar, restaurar o publicar. Se puede recuperar una publicación, una sección o todo el sitio. Al recuperar una versión anterior a una publicación, se obtiene el contenido que estaba publicado antes de ella. La recuperación siempre queda en borrador hasta revisar y publicar.

El panel muestra las últimas 100 entradas; la hoja conserva todas. Si un guardado falla, recarga el panel y revisa su estado e historial antes de repetirlo. Las copias completas del diseño y código son independientes de este historial de contenido.

## Desarrollo y pruebas

Con Node.js, ejecuta `npm run preview`. Abre `http://127.0.0.1:4173/` para la página y `/admin/` para la simulación. Sus cambios se guardan solo en el navegador; no alteran el sitio real.

- `npm test`: límites del día 14 y medianoche, seis recientes y archivo completo, campos, porcentajes, conversión de pestañas, permisos, publicación separada, conflictos y restauración.
- `npm run test:browser`: requiere Playwright y Chrome; revisa las diez páginas a 360, 768, 1024 y 1440 px, imágenes, ondas, desplazamiento, menú y flujos del editor.
- `npm run sync:content`: mantiene sincronizados el modelo compartido, `Model.gs`, el modelo incluido en Admin, el panel de simulación y Seed.

El formulario de contacto conserva FormSubmit. Las pruebas automatizadas no envían correos. Una comprobación real de envío se hace expresamente durante la activación.
