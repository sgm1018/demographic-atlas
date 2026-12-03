# Verificación de la edición web

Controles realizados al separar el HTML INE_COMPLETO:

- Comparación estructural de los doce bloques JSON del HTML original con los reconstruidos a partir de los 18 JSON nuevos: igualdad completa, incluyendo valores ausentes, códigos, límites y adscripciones.
- Comprobación de sintaxis JavaScript con Node.js.
- Prueba del cargador y del motor en Chromium con respuestas JSON locales simuladas, debido a bloqueo de la navegación HTTP en el entorno de ejecución.
- Inicialización de 52 provincias; visualización de los nueve modos, 19 CCAA, 340 comarcas, 8.132 municipios en el modo de población; filtro Burgos con 10 comarcas y 371 municipios.
- Filtros de año, sexo, nacionalidad, edad y unidad; selección territorial y exportación CSV.
- Comparación de filas, valores y población de referencia del atlas web y HTML original en Burgos, año 2025, modo absoluto: resultados iguales en las nueve capas.
- No se detectaron errores de JavaScript en las pruebas funcionales.
- Todos los archivos están por debajo de 25 MiB. El mayor es `cartografia/municipios.json` (13.113.219 bytes).
- `integridad.json` contiene el tamaño y hash SHA-256 de los 18 archivos JSON.

Pendiente: comprobar la publicación real en GitHub Pages y la velocidad de carga en redes y dispositivos de terceros. La prueba simulada no equivale a una navegación real en GitHub. No se ha realizado una auditoría independiente de los CSV originales, sino una comprobación de conservación de los datos y resultados del atlas anterior.
