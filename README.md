# Atlas Demográfico de España

Visor cartográfico interactivo de migraciones (2021–2025) y población (2021–2026), a partir de las tablas oficiales del INE. Proyecto independiente, no afiliado al INE, IGN/CNIG ni MAPA. Edición web 1.0, diciembre de 2026.

## Publicar gratuitamente en GitHub Pages

1. Descomprime `Atlas_Demografico_GitHub.zip`. Abre la carpeta `atlas-demografico-github`.
2. En [github.com/new](https://github.com/new), crea un repositorio público llamado `atlas-demografico`. Puedes inicializarlo con un README.
3. En el repositorio, selecciona **Add file → Upload files**. Arrastra **el contenido** de la carpeta descomprimida, conservando las subcarpetas `assets/`, `datos/`, `cartografia/` y `documentacion/`. No subas el ZIP ni la carpeta contenedora como un único elemento. El archivo `index.html` debe quedar en la raíz del repositorio. Confirma los cambios con **Commit changes**. Si tu sistema no muestra el archivo oculto `.nojekyll`, créalo desde **Add file → Create new file** escribiendo exactamente `.nojekyll` como nombre y guarda el archivo (puede estar vacío).
4. Ve a **Settings → Pages → Build and deployment**. Selecciona **Deploy from a branch**, rama `main`, carpeta `/(root)` y pulsa **Save**.
5. En Settings → Pages consulta la dirección publicada, habitualmente `https://TU_USUARIO.github.io/atlas-demografico/`. Compártela con quien quieras. No necesitarán cuenta de GitHub para consultar el sitio público.

Cada archivo individual ocupa menos de 25 MiB, el máximo permitido por la subida web de GitHub. No se requiere Git LFS, GitHub Desktop, Node.js ni proceso de compilación. Si la subida de carpetas desde tu navegador presenta problemas, utiliza [GitHub Desktop](https://desktop.github.com/) o Git, conservando la estructura.

Documentación oficial: [configurar GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) y [subir archivos](https://docs.github.com/es/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).

## Probar la versión web en el ordenador (opcional)

Abre una terminal en la carpeta `atlas-demografico-github` y ejecuta:

```sh
python -m http.server 8000
```

En Windows puedes usar `py -m http.server 8000` si `python` no está en PATH. Entra en `http://localhost:8000/`. Pulsa Ctrl+C en la terminal para detener el servidor. No abras directamente `index.html` con doble clic: la edición web utiliza `fetch()` para cargar JSON y los navegadores restringen su acceso desde `file://`. Para compartir un único archivo por correo conserva la edición HTML autónoma anterior.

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

## Actualizaciones

Al incorporar una nueva publicación del INE, genera los JSON con el esquema que utiliza `assets/atlas.js` y revisa conjuntamente los índices de año, las etiquetas y la cobertura. Los JSON no son CSV originales: son matrices compactas codificadas para el motor. No sustituyas un JSON por un CSV ni añadas un año simplemente renombrando un archivo. Actualiza la metodología, el pie de página, el historial y el manifiesto de integridad; comprueba los resultados contra los totales oficiales antes de publicar. Las modificaciones en `main` mantienen la misma URL de GitHub Pages.

## Fuentes y reutilización

Consulta [Metodología](documentacion/metodologia.md) para el inventario de tablas y cartografía, atribución y condiciones de reutilización. La cartografía es una obra derivada de datos IGN/CNIG y MAPA. No se ha asignado una licencia propia al código del proyecto: el responsable del repositorio puede decidir cómo licenciarlo. Las condiciones de reutilización de las fuentes originales se mantienen.
