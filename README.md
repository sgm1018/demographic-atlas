# Atlas Demográfico de España

Visor cartográfico interactivo de migraciones (2021–2025) y población (2021–2026), a partir de las tablas oficiales del INE. Proyecto independiente, no afiliado al INE, IGN/CNIG ni MAPA. Edición web 1.0, diciembre de 2026.

## Qué contiene

- Nueve capas de información estadística: saldo general, interior por nacimiento, interior por nacionalidad, provincia por edad y nacimiento, provincia por edad y nacionalidad, exterior de capitales por nacimiento y nacionalidad, interior de capitales por edad, exterior de capitales por edad y población por edad y nacimiento.
- 8.132 municipios, 340 agrupaciones comarcales, 52 provincias y ciudades autónomas, 19 comunidades y ciudades autónomas.
- Filtros de año, territorio, sexo, edad, nacionalidad, nacimiento y unidad, según lo que publican las tablas. Mapa SVG, zoom, detalle anual y exportación CSV.
- Sin modelos migratorios, interpolaciones ni estimaciones añadidas. Las combinaciones no publicadas se deshabilitan.
- Todas las geometrías y datos se sirven desde el propio repositorio: sin APIs externas ni claves, bibliotecas remotas, cookies propias ni servidor de aplicaciones. La primera visita carga los 18 JSON; la separación facilita el mantenimiento y el uso de caché del navegador, pero no reduce por sí misma el volumen estadístico descargado.

## Estructura

```text
index.html                 Entrada de la web
.nojekyll                  Publicación estática sin Jekyll
assets/
  styles.css               Estilos
  boot.js                  Carga de datos y tratamiento de errores
  atlas.js                 Motor del visor
cartografia/
  municipios.json
  comarcas.json
  provincias.json
  ccaa.json
  comarcas-por-provincia.json
  metadatos.json           Adscripciones, cobertura, fuentes y recintos especiales
datos/                     12 JSON de estadísticas y etiquetas de edad
documentacion/
  metodologia.md          Definiciones, fuentes y límites
  adscripcion_comarcal_Espana.csv
  integridad.json          SHA-256 y tamaño de cada JSON
  verificacion.md         Controles realizados
README.md
CHANGELOG.md
```


Publicación inicial del atlas demográfico.
