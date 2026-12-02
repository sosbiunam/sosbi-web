# Verificación del alcance SOSBI

## Respaldos

- [Versión local anterior a la auditoría](https://drive.google.com/file/d/1OqV09HfeJRdH3uoRNAgVfK5ZTwCsJckf/view): HTML, estilos, scripts e imágenes.
- [Repositorio original completo](https://drive.google.com/file/d/1JTsqPu8PCAAwL-Obf3Y4k0C2V_nxvzNQ/view): commit `1ce48875ffd8450fc785426fa8576b5496139393`, con 74 archivos verificados contra sus hashes de Git. Incluye manifiesto con tamaños y SHA-256.

## Cambios implementados

| Punto solicitado | Resultado |
| --- | --- |
| Conservar distribución, tarjetas y colores | Se mantiene la plantilla; las secciones leen campos definidos y escapados de forma segura |
| Menú y desplazamiento | Menú adaptable, submenú móvil funcional y un solo desplazamiento vertical principal |
| Ondas y espacios | Ajustes de ondas, separaciones y tamaños; comprobaciones geométricas en las pruebas de navegador |
| Carrusel | Cálculo real de separación, títulos largos y casos con 0, 1, 2 y 7 anuncios; teclado, pausa y gesto táctil |
| Pestañas específicas | Eventos, Anuncios, Proyectos en desarrollo, Programas activos, Próximos lanzamientos, Cursos, Mesa directiva, Contacto e Historial |
| Información inicial | Se cargaron los datos existentes; no se requiere volver a capturarlos |
| Editar → vista previa → publicar | Borrador y versión pública separados; publicación condicionada a revisar el borrador actual |
| Eventos | Fecha de término, etiqueta Finalizado, corte del día 14 en Ciudad de México y revisión diaria preparada |
| Seis recientes y archivo | Se muestran seis por fecha descendente; los anteriores continúan consultables |
| Próximos vacíos | Tarjeta con “Próximamente tendremos nuevos eventos. ¡Mantente atento!” |
| Anuncios independientes | Cuatro categorías y colores; publicación, ocultación, orden y recuperación sin mezclarlos con eventos |
| Mesa y coordinaciones | Un registro por cargo; nombres, fotografías y enlace profesional compartidos |
| Contacto | Los teléfonos se editan una vez y aparecen en todas las páginas; correo fijo |
| Inicio | Retirada la referencia anterior de colaboración; se conserva la última indicación “Colaboración Invierno 2026” |
| Cursos | Catálogo de diez flyers conservado, campos editables, “Proyecto Sinapsis 2.0” y “Fechas por anunciar” |
| Imágenes faltantes | Las siete imágenes solicitadas están colocadas; Reclutamiento y Integración son las copias indicadas |
| Jornada de Orientación Vocacional | Retirada según la última indicación confirmada |

## Activación pendiente

El código, los datos iniciales, el editor y la revisión diaria están preparados. **Instalar, autorizar y desplegar Apps Script en la cuenta SOSBI todavía requiere completar el acceso a Google**. Hasta conectar su endpoint, la página muestra los datos iniciales y el panel público es una simulación. Las pruebas del backend utilizan servicios simulados; no sustituyen la comprobación de una implementación real de Google.

La imagen específica de la nueva colaboración no se recibió entre las siete imágenes de coordinaciones. Se conserva temporalmente el logotipo en esa tarjeta. No se añadió una categoría Concurso sin confirmación.
