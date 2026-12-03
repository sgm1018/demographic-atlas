<div align="center">

# Demographic Atlas

Explore where people live and how they move. The first edition maps Spain’s population and migration down to all 8,132 municipalities.

[**Open the Spain explorer**](https://demographic-atlas-t8tt.vercel.app/countries/spain/#explorer) · [Explore the globe](https://demographic-atlas-t8tt.vercel.app/) · [Run locally](#quick-start)

[![Astro 7](https://img.shields.io/badge/Astro-7-77339B?style=for-the-badge&logo=astro&logoColor=white)](package.json)
[![Node.js 22.23.4 or newer](https://img.shields.io/badge/Node.js-22.23.4%2B-285B46?style=for-the-badge&logo=nodedotjs&logoColor=white)](package.json)
[![GitHub stars](https://img.shields.io/github/stars/sgm1018/demographic-atlas?style=for-the-badge)](https://github.com/sgm1018/demographic-atlas/stargazers)

</div>

## Explore Spain

Which provinces gained residents through moves *within Spain* in 2025? Open **Official net migration**, choose **Internal** and set the unit to **% of total population** to compare places of different sizes. Select a province on the map or in **Territory rankings** to see its annual figures. **Download data (CSV)** exports the results for the current filters.

<p align="center">
  <a href="https://demographic-atlas-t8tt.vercel.app/countries/spain/#explorer"><img src="docs/images/spain-explorer.webp" width="640" alt="Spanish provinces coloured by internal net migration as a share of population in 2025, with a red-to-green percentage scale."></a>
</p>

The globe places the Canary Islands off the African coast. **Flat map** brings them into the same frame as the mainland. On a phone, swipe sideways to rotate the globe, pinch to zoom and tap a territory for its figures.

| What you can compare | Coverage |
| --- | --- |
| Migration | Calendar years 2021–2025. Explore net migration, arrivals and departures, with age, birthplace, nationality and sex breakdowns where the source table provides them. |
| Resident population | Residents on 1 January of each year from 2021 to 2026, with age, sex and birthplace filters. |
| Places | 8,132 municipalities, 340 working districts (*comarcas*), 50 provinces and 17 autonomous communities. Ceuta and Melilla also appear at both the provincial and regional levels. Separate migration tables cover the 50 provincial capitals. |

Spain’s National Statistics Institute (INE) supplies the figures. IGN/CNIG supplies administrative boundaries, and the atlas uses MAPA agricultural districts to group municipalities. The globe combines locally hosted Natural Earth outlines and NASA Blue Marble imagery. Missing observations remain missing. [Methodology and source tables](public/documentacion/metodologia.md)

## Quick start

Use **Node.js 22.23.4 or newer** with npm.

```sh
git clone https://github.com/sgm1018/demographic-atlas.git
cd demographic-atlas
npm ci
npm run dev
```

Open [the local atlas](http://127.0.0.1:8765/). The maps and statistics ship with the repository.

**Debug with VS Code.** After `npm ci`, open the repository folder in VS Code, select **Debug the atlas** in **Run and Debug**, and press **F5**. This starts Astro and opens Microsoft Edge. Set a breakpoint in `selectRow`, then click a province or a ranking entry. [Explorer source](src/scripts/spain/explorer.js)

| Command | Result |
| --- | --- |
| `npm run build` | Generate the static site in `dist/`. |
| `npm run preview` | Serve the built site locally at the address printed by Astro. |
| `node --test` | Check geographic projections, islands and enclaves, and URL generation for different deployment paths. |

Vercel serves the site at the domain root. The GitHub Pages workflow builds it under the repository path. For another host, set `SITE_URL` to the public origin and `BASE_PATH` to the mount path before building. [Build configuration](astro.config.mjs) · [Pages workflow](.github/workflows/pages.yml)

## Repository guide

```text
docs/                    Design decisions and map research
public/
  cartografia/           Spanish boundaries and territory metadata
  datos/                 INE statistics and age groups
  documentacion/         Source notes, district assignments and checksums
  globe/                 World boundaries and satellite imagery
scripts/                 Cover art and globe asset generators
src/
  components/            Atlas cover, Spain explorer and national figures
  data/                  Country registry and edition metadata
  pages/                 Country routes, methodology and search metadata
  scripts/               Globe controls, filters and CSV export
tests/                   Geographic regression tests
```

| If you want to… | Start here |
| --- | --- |
| Trace a figure or reuse the data | [Source tables and reuse terms](public/documentacion/metodologia.md) · [Verification notes](public/documentacion/verificacion.md) · [SHA-256 manifest](public/documentacion/integridad.json) |
| Look up a municipality’s district | [Municipality-to-district assignments (CSV)](public/documentacion/adscripcion_comarcal_Espana.csv) |
| Add a country edition | [Country registry](src/data/countries.ts) · [Edition checklist and style guide](docs/style-and-organization.md#adding-a-country) |
| Understand the map choices | [Open-source map comparison and demos](docs/open-source-maps.md) |
| Follow the project’s history | [Changelog](CHANGELOG.md) · [Original Demographic Atlas](https://github.com/Demographics-ATLAS/demographic-atlas) |

## Contributing

For a data correction, include the territory, year, indicator and source table so a reviewer can reproduce the figure. For a new country edition, follow the edition checklist above and document its territorial units and data sources.

[![Contributor avatars](https://contrib.rocks/image?repo=sgm1018/demographic-atlas)](https://github.com/sgm1018/demographic-atlas/graphs/contributors)

<details>
<summary>GitHub star history</summary>

[![GitHub star history for this fork](https://api.star-history.com/svg?repos=sgm1018/demographic-atlas&type=Date)](https://star-history.com/#sgm1018/demographic-atlas&Date)

</details>
