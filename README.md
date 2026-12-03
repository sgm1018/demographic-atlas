# Demographic Atlas

An independent, English-language atlas of population and migration. The first country edition covers Spain, with migration from 2021 through 2025 and population from 2021 through 2026. INE supplies the statistics, IGN/CNIG supplies administrative boundaries and MAPA supplies the agricultural districts used for grouping municipalities.

## Run locally

Use Node.js 22.23.4 or newer and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open the local address printed by Astro. To debug in VS Code, open the repository folder, select **Debug the atlas** in Run and Debug, and press **F5**. Set a breakpoint in the explorer script, then click a territory in the map or table.

## Build and preview

```sh
npm run build
npm run preview
```

The build produces a static site in `dist/`. Its GitHub link, stars and default Pages address follow `GITHUB_REPOSITORY` in Actions or the GitHub `origin` remote locally. The preview serves this project under `/demographic-atlas/`. Set `SITE_URL` and `BASE_PATH` when building for a different host or path.

## Explore the atlas

- **Home** introduces the atlas. Choose **Explore the globe**, rotate the Earth and select a highlighted country to enter its edition. Each edition also has a direct link in the country index.
- **[Spain](https://demographics-atlas.github.io/demographic-atlas/countries/spain/)** covers 8,132 municipalities, 340 working groups of municipalities (*comarcas*), 52 provinces and autonomous cities, and 19 autonomous communities and cities.
- **[Methodology](https://demographics-atlas.github.io/demographic-atlas/methodology/)** explains the time periods, formulas, territorial groupings, source tables and reuse terms.

The nine explorer layers cover migration balances, internal moves by birthplace, internal moves by nationality, provincial balances by age and birthplace, provincial balances by age and nationality, international moves in capitals by birthplace and nationality, internal moves in capitals by age, international moves in capitals by age, and population by age and birthplace. The available filters follow each source table. Readers can zoom the map, select a territory, inspect annual values and export a CSV.

Spain opens on a globe. Drag to rotate, scroll or pinch to zoom, or use the keyboard and map controls. Selecting a territory in the map or the table shows its figures. Choose **Flat map** to compare mainland Spain and the Canary Islands in a single frame.

The atlas uses observed values and direct calculations. Gaps remain missing. The Spanish edition includes 18 local data and geometry files. The explorer loads four for the opening provincial map and requests the rest as readers change indicators or geographic levels. The globe uses locally hosted Natural Earth outlines and NASA Blue Marble imagery. The national time series, source explanations and navigation are available in static HTML.

## Repository structure

| Location | Purpose |
| --- | --- |
| `src/pages/` | Astro routes for the home page, countries and methodology |
| `src/layouts/` | Shared page structure and metadata |
| `src/components/` | Landing page, country content and interactive explorer |
| `src/data/countries.ts` | Registry of published country editions |
| `src/scripts/` | Browser code for the interactive map and controls |
| `src/styles/` | Shared typography, layout and explorer styles |
| `public/cartografia/` | Six geometry and metadata files, including source details and special areas |
| `public/datos/` | Twelve statistical and age-label files |
| `public/globe/` | World outlines and NASA Blue Marble imagery shared by the country picker and explorer |
| `public/documentacion/` | Detailed methodology, municipal assignments, verification notes and SHA-256 manifest |
| `docs/style-and-organization.md` | Design, navigation and editorial plan for future editions |

[Style and organization plan](docs/style-and-organization.md) · [Open-source map comparison and live demos](docs/open-source-maps.md) · [Edition history](CHANGELOG.md)
