# Methodology and provenance

Spain, web edition 1.0, December 2026. Migration covers 2021–2025. Population covers 2021–2026. This independent edition preserves the statistics and cartography of the standalone `INE_COMPLETO` atlas.

## Statistical data

Spain’s National Statistics Institute (INE) publishes the Statistics on Migrations and Changes of Residence and the Annual Population Census. The original atlas used CSV tables supplied for its December 2026 edition. The JSON files preserve those observations and direct calculations such as arrivals minus departures, territorial sums and percentages. All reported migration measures come from the available observations.

| INE table | Content | Atlas file |
| --- | --- | --- |
| [69767](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69767) | Total, internal and international balances by territory and sex | saldos-69767.json |
| [68065](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=68065) | Annual reference population | poblacion-68065.json |
| [68536](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=68536) | Population by sex, age and country of birth | poblacion-edad-nacimiento-68536.json |
| [69744](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69744), [69746](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69746) | Internal arrivals and departures by birthplace | interior-nacimiento.json |
| [69743](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69743), [69745](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69745) | Internal arrivals and departures by nationality | interior-nacionalidad.json |
| [69765](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69765) | Provincial balances by age and birthplace | provincias-edad-nacimiento-69765.json |
| [69764](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69764) | Provincial balances by age and nationality | provincias-edad-nacionalidad-69764.json |
| [69698](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69698), [69713](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69713) | International arrivals and departures in capitals by birthplace and nationality | capitales-exterior-nacimiento-nacionalidad.json |
| [69747](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69747), [69750](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69750) | Internal arrivals and departures in capitals by age | capitales-interior-edad.json |
| [69697](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69697), [69712](https://www.ine.es/jaxiT3/Tabla.htm?L=1&t=69712) | International arrivals and departures in capitals by age | capitales-exterior-edad.json |

The age bands are stored in `grupos-edad-quinquenales.json` and `grupos-edad-exterior-capitales.json`. Internal and international migration in capitals use different age bands. The atlas retains the published groups. It keeps birthplace and nationality separate except for the capital-city table that cross-tabulates them. The capital-specific tables cover the 50 provincial capitals and exclude Ceuta and Melilla.

## Definitions and percentages

- Net migration equals arrivals minus departures. Births and deaths are excluded. A zero balance can include moves in both directions.
- Internal migration means a change of residence within Spain. Moves within a province cancel in its provincial balance. Its interprovincial balance reflects moves between provinces. Summing municipal arrivals or departures includes moves within the grouped territory.
- Comarca totals add the municipal counts. Autonomous community totals add provincial or municipal counts, depending on the layer. The atlas uses only the breakdowns published in the source tables.
- The annual percentage divides the migration measure by the population on 1 January of that year and multiplies by 100. By default, the denominator includes everyone in the territory. For internal migration by birthplace, the group-percentage option uses the population of the selected sex and birthplace. Regional percentages use summed numerators and denominators.
- The cumulative 2021–2025 percentage divides the sum of available flows or balances by the mean population over the available period and multiplies by 100. It describes the entire period. Missing values retain their status. Usansolo has records from 2024 onwards, and the explorer identifies incomplete coverage.
- Population by age counts residents on 1 January. Age-specific migration and population figures use the published observations without cohort estimates.

## Cartography and comarcas

The boundaries derive from the administrative polygons of the National Geographic Institute and National Centre for Geographic Information (IGN/CNIG). The atlas identifies its geometry as the August 2026 edition. It simplifies the original polygons for screen display at a tolerance of 35–75 metres and groups them by merging municipalities. The same boundaries apply to every observation year. The map shows 81 jointly administered areas without statistical codes in grey. It omits seven special areas that lack a provincial assignment. [IGN/CNIG administrative boundaries](https://centrodedescargas.cnig.es/CentroDescargas/limites-municipales-provinciales-autonomicos) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The globe converts the stored vertices from ETRS89 / LAEA Europe (EPSG:3035) to geographic longitude and latitude. Each SVG x coordinate is easting in kilometres. Negating the SVG y coordinate gives northing in kilometres. The inverse projection uses the GRS 1980 ellipsoid and preserves multipart territories, enclaves and municipal identifiers. The Canary Islands appear off the African coast on the globe. [European Environment Agency reference system](https://epanet.eea.europa.eu/Eionet/workspace/docs/about-the-eea-reference-grid.pdf) · [IOGP coordinate conversion formulas, method 9820](https://epsg.org/guidance-notes.html)

To check the conversion, we compared all 3,987 stored vertices from nine municipalities with IGN’s administrative-unit polygons on 3 December 2026. The sample covered Abla, Palma, Barcelona, A Coruña, Madrid, Las Palmas de Gran Canaria, Santa Cruz de Tenerife, Ceuta and Melilla. Reprojecting the IGN polygons into EPSG:3035 and measuring each stored vertex’s distance to the nearest official boundary segment gave a maximum below seven metres, consistent with the stored ten-metre coordinate precision. This measures the positions of retained vertices. The simplification tolerance above also affects the shape of the lines between them. [IGN administrative-unit features](https://api-features.ign.es/collections/administrativeunit)

The working classification derives from the agricultural districts of Spain’s Ministry of Agriculture, Fisheries and Food (MAPA). The atlas records January 2026 for its source copy. MAPA’s download page lists January 2022 as the map’s update date. These districts group municipalities for agricultural analysis. Their status and boundaries differ from those of regional administrative divisions. [MAPA agricultural districts](https://www.mapa.gob.es/en/cartografia-y-sig/ide/descargas/agricultura/comarcas_agrarias)

The atlas retains its own ten groups for Burgos, including La Bureba, Ebro and Riojilla Burgalesa, and its treatment of the autonomous cities. It applies the working classification across Spain without substituting regional divisions or *veguerías*. The original atlas assigned Cádiz to the single agricultural district it intersected, with 70.3% overlap. [Download the full municipality assignments](adscripcion_comarcal_Espana.csv)

## Reuse and verification

- Credit INE for the statistical source, give the access date and describe the data you used. Identify the atlas as an independent publication and credit it for its own groupings. [INE legal notice and reuse terms](https://www.ine.es/aviso_legal/)
- Credit IGN/CNIG for the administrative boundaries and identify the simplification and aggregation. Credit MAPA for the agricultural source and identify changes to the assignments. [CNIG Download Centre](https://centrodedescargas.cnig.es/CentroDescargas/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- The original web edition preserved the previous atlas’s values and calculations. The validation compared format and results with the standalone edition. Its scope and limitations are documented in the [verification record](verificacion.md).
