# Verification of the original web edition

These checks were performed when the original standalone `INE_COMPLETO` HTML file was split into the first web edition. They describe the December 2026 statistical snapshot.

- The twelve JSON blocks from the original HTML were compared with the same blocks reconstructed from the 18 separate JSON files. The structures, missing values, codes, boundaries and assignments matched in full.
- JavaScript syntax was checked with Node.js. The loader and engine were exercised in Chromium using simulated local JSON responses because the test environment blocked HTTP navigation.
- Initialization produced 52 province-level areas. The nine modes were displayed. The population view contained 19 autonomous communities and cities, 340 comarcas and 8,132 municipalities. Filtering to Burgos produced ten comarcas and 371 municipalities.
- Tests exercised year, sex, nationality, age and unit filters, territorial selection and CSV export.
- For Burgos in 2025, the web and standalone editions produced identical rows, values and reference populations in absolute mode across all nine layers.
- The functional tests recorded no JavaScript errors.
- Each JSON file was under 25 MiB. The largest, `cartografia/municipios.json`, measured 13,113,219 bytes.
- The [integrity manifest](integridad.json) records the size and SHA-256 hash of all 18 files, using their public paths.

The original checks covered preservation of the preceding atlas’s data and results. Independent auditing of the original source CSVs, verification of the deployed GitHub Pages site and performance measurement on third-party devices and networks were outside their scope.
