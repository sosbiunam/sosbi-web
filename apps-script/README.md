# Administración de SOSBI

La hoja ya está creada y poblada con el contenido de la página:
https://docs.google.com/spreadsheets/d/1ufCO5z25BDxGPBrCJtqL6dvChQXG6ANVTwc_0526zwA/edit

## Instalación inicial (una sola vez)

1. Iniciar sesión con **sosbi.unam@gmail.com** y abrir la hoja.
2. Abrir **Extensiones → Apps Script**. Crear un proyecto ligado a esta hoja, no una aplicación web pública.
3. Sustituir el contenido de **Code.gs** por el archivo `Code.gs` de esta carpeta.
4. Añadir un archivo HTML llamado **Imagen** y copiar `Imagen.html`.
5. En la configuración del proyecto mostrar el manifiesto y copiar `appsscript.json`. Guardar.
6. Recargar la hoja. El menú **SOSBI** aparece al abrirla.
7. Tras publicar los cambios de la página en GitHub, ejecutar **SOSBI → Activar editor y guardar respaldo inicial**. Autorizar la ejecución con la cuenta de SOSBI.
8. Para que el editor escriba en el repositorio, crear en GitHub un token de acceso específico, limitado a **sosbiunam/sosbi-web**, con **Contents: Read and write**. Introducirlo en **SOSBI → Configurar conexión con GitHub**. No pegar tokens en celdas ni en el repositorio. Solo los editores de confianza deben editar este script.
9. Ejecutar **SOSBI → Instalar revisión diaria de eventos**. Es idempotente: no duplica activadores.

No hace falta desplegar Apps Script como aplicación web. La página pública lee únicamente `data/content.json` de GitHub; las hojas, borradores y fotografías originales de Drive permanecen privados. Las imágenes usadas al publicar sí se copian al repositorio público.

## Uso cotidiano

- Editar las pestañas; conservar los encabezados y los IDs existentes. Para un registro nuevo, crear un ID único sin espacios (por ejemplo `evento-2027-01`).
- Marcar **Publicar** para mostrar un registro. Desmarcarlo para ocultarlo.
- Fechas: **AAAA-MM-DD**; los eventos de varios días usan inicio y fin.
- Anuncios: únicamente Novedad, Proyecto, Curso y Evento. Son independientes de la agenda.
- Etiquetas de proyecto: separar con `|`. Porcentaje: un número de 0 a 100.
- Imagen: ruta `images/...`, URL HTTPS o enlace a una imagen de Drive. El menú de carga acepta JPG, PNG y WebP de hasta 5 MB, guarda el original en Drive y escribe su enlace en la celda seleccionada.
- Fotografías horizontales recomendadas: 1200 × 630 px. Flyers: proporción original completa. No es necesario redibujar ni regenerar las imágenes.
- Usar **Vista previa** y después **Publicar cambios**. El script valida fechas, IDs, categorías y porcentajes antes de cambiar la página.
- GitHub Pages puede tardar unos minutos en reflejar el commit. La hoja no se publica con cada edición de una celda.

## Eventos

El día se calcula en **America/Mexico_City**. Un evento permanece en próximos hasta que hayan transcurrido 14 días desde su fecha final. Si ya terminó, aparece como Finalizado y no se ofrece el registro. A partir del día 14 se incluye en recientes, ordenado por fecha descendente. Se muestran seis eventos y hay Ver más cuando existen otros. Si no quedan próximos, aparece una tarjeta de espera.

La página aplica esta regla al abrirse, incluso si falla el activador. La revisión diaria utiliza solamente la última versión publicada: nunca publica cambios pendientes de un borrador.

## Historial y recuperación

Cada publicación conserva un JSON privado en Drive y registra su versión, fecha, responsable y commit en Historial. **Restaurar versión como borrador** recupera ese contenido en las hojas; no publica hasta pulsar Publicar cambios. Antes de restaurar también se conserva una copia privada del borrador.

El respaldo íntegro del código anterior está en la rama **respaldo/2026-12-01**. Los cambios de código se revierten con Git; el historial de la hoja cubre el contenido.

## Estado de esta entrega

Código preparado y hoja creada. La instalación/autorización del script, la prueba visual en navegador y la incorporación de las cinco imágenes adjuntas requieren recuperar el acceso a la computadora. No se han verificado las llamadas a GitHub desde Apps Script ni una publicación real desde el menú. El cambio está preparado en una rama de trabajo para completar estas pruebas antes de publicar.
