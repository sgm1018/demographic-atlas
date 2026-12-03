# Changelog

## Astro migration — December 2026

- Moved the site into a static Astro project with an English home page, a dedicated Spain explorer and a methodology page.
- Added an animated cartographic introduction, an extensible country registry and an English style and organization plan.
- Added an interactive Earth with satellite imagery, a country picker and flights to Spain’s administrative territories. The globe and flat map share filters, territory selection and CSV exports.
- Added crawlable country coverage, measure definitions and links to the relevant source tables.
- Updated the VS Code launch configuration for the Astro development server.

## 1.0 — December 2026

First web edition for GitHub Pages, based on the standalone `INE_COMPLETO` atlas.

- Split the code, styles, cartography and statistics into static files.
- Added relative loading paths compatible with project sites, a progress bar and error messages.
- Preserved the original HTML’s twelve statistical and cartographic blocks, nine layers, four territorial levels and comarca classification.
- Added a public header, links to the methodology and municipal groupings, publication documentation and attribution.
- Retained the original indicators and their published values.
- Removed the hidden population import and HTML save controls. The web edition updates its data in JSON files. The earlier standalone version serves offline use.
