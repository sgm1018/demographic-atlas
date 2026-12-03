# Style and organization plan

Demographic Atlas helps readers answer two questions about a specific place: how many people live there, and how migration has changed it. Spain is the first published edition. The navigation, country registry and page templates should accommodate more editions as their data becomes available.

## Information architecture

| Destination | Reader’s task | Contents |
| --- | --- | --- |
| Home `/` | Choose an edition | An animated cartographic introduction, a direct route into Spain and a list of published countries. The list sits at `#countries`. |
| Country `/countries/{slug}/` | Explore observations and understand a result | Country name, time coverage, interactive map with equivalent table, local definitions, a dated national finding and links to the original data. Spain’s map sits at `#explorer`. |
| Methodology `/methodology/` | Reproduce an interpretation | Measure definitions, formulas, missing-data rules, boundary treatment, source-table identifiers, credits, detailed notes and downloads. |
| Source downloads | Inspect or reuse the edition | Original tables, territorial assignments and file checksums. Link each file from the relevant country or methodology page with its format in the label. |

The header links the country index, methodology and GitHub repository. The repository button displays its GitHub star count. Astro reads the count while generating pages and uses a dated snapshot when GitHub is unavailable. Keep the link and star count visible on narrow screens. The footer keeps source information accessible after a long map session. Use a single country URL for in-page filter states. Create a separate page only when it answers a distinct question with substantive, sourced content.

## Visual language

Use the proportions of a printed atlas. A large serif headline introduces the home page, the geographic drawing carries the visual weight, and a short description leads directly into the active country. Give data views more room than the introductory copy. At narrow widths, stack the headline, map and actions in reading order. Keep the table scrollable inside its region when the measurements cannot fit the viewport.

| Role | Choice | Use |
| --- | --- | --- |
| Paper | Warm ivory, `#f8f6ef` | Main canvas and breathing room around maps |
| Ink | Deep charcoal green, `#202b25` | Headlines, body text and essential marks |
| Secondary text | Muted green-grey, `#505e54` | Coverage notes, captions and secondary navigation |
| Accent | Vermilion, `#b83e28` | Primary actions, links and selected editorial details |
| Rule | Pale grey-green, `#d4d7c9` | Section boundaries, tables and quiet map framing |
| Display type | Self-hosted Instrument Serif, with Georgia fallback | Headlines, country names and large figures |
| Reading type | Self-hosted Source Sans 3, with system sans-serif fallback | Explanations, source links, table cells and controls |

Use left-aligned prose, readable paragraph widths and generous space around section headings. Right-align comparable numbers in tables where the design permits. Apply tabular numerals and keep the sign, unit and time period close to the value. Allow long local place names to wrap. Reserve saturated statistical colours for values with an accompanying legend.

## Maps, motion and access

1. Use real geographic boundaries. Label any stylised route or transition as illustrative if a reader could mistake it for a measured migration flow. Keep the geographic outline visible before scripting runs.
2. The current hero assembles a wireframe globe, draws the continents and turns toward Spain. A final marker locates Madrid. The sequence plays once when visible and has a replay button. Show the finished map immediately for reduced-motion preferences and leave playback optional in data-saving mode. The [cover-art generator](../scripts/cover-art/generate.mjs) records the data source, projection and camera settings.
3. Give interactive controls visible labels, accessible names and keyboard focus. A table must provide an equivalent way to select territories and inspect measures. Pair map colours with a labelled scale and numeric values. Distinguish zero, negative values and missing observations in text.
4. The home illustration offers **Explore the globe**. Load the interactive Earth on demand and highlight published editions by ISO code. Keep the star field, atmospheric rim and surface shading behind the data. A country opens on its own boundaries, with the same colours, selection and legend in globe and flat views. Fit island groups at their geographic positions on the globe and retain the inset on the flat map.
5. Keep the full statistical payload on the country explorer. The home illustration should use simplified paths. The home and methodology pages should render their main content without loading the explorer’s data or waiting for client JavaScript.
6. Check reading order, long labels, keyboard selection, reduced motion and a narrow viewport before publishing a new country edition.

## English editorial style

Use sentence case for section titles and control labels. Use English descriptions with the source’s place names and diacritics. Define a local category at first use, such as “comarca, a group of municipalities”. Name a measure precisely: a migration balance counts arrivals minus departures, while population measures residents on a reference date.

Every reported number needs a place, unit, period or reference date, and source. A sentence such as “Spain recorded 612,770 more arrivals from abroad than departures abroad in 2025” can stand on its own and links directly to the release. Publish signed balances explicitly, spell out a missing figure in prose and name the denominator of every rate. Preserve unchanged source identifiers in downloads.

## Search and answer discovery

- Render the country scope, key findings and definitions in the initial HTML. Keep the underlying tables and methodology one descriptive link away from the claims they support.
- Give each public route a unique title, useful description, single primary heading and canonical URL on its deployed origin. List only published canonical routes in the sitemap. Test robots and sitemap URLs under the actual project prefix.
- Use question headings when they express genuine reader needs. Follow each with a direct answer, then the measurement details needed to cite or reproduce it. Cite a release for a dated finding and a table for an ongoing series.
- Keep machine-readable page and dataset metadata aligned with the visible coverage, source and dates. Update the editorial text and metadata together when the statistical edition changes.
- After deployment, inspect the canonical URL, status code, snippet eligibility, structured data and sitemap in the search engine’s tools. Observe the queries readers actually use before adding new pages. [Google Search guidance on AI features](https://developers.google.com/search/docs/appearance/ai-features)

## Adding a country

1. Collect the publisher, stable source links, data releases, units, dates and reuse terms. Record which territorial and demographic breakdowns are supported. List limitations, administrative changes and missing observations.
2. Add the country’s slug, ISO code, English name, title, description and year coverage to `src/data/countries.ts`. Connect its explorer and overview to its own territory definitions and sources. Maintain the existing Spain file URLs for published citations.
3. Write an English country introduction and a sourced observation. Explain how the new edition handles geographies, population reference dates and rates. Add a country-specific methodology section if its calculations differ from Spain’s.
4. Compare a sample of map and table values with the source, test supported filter combinations and CSV output, and verify links and metadata on the production build. Publish the country navigation entry and sitemap route together when the edition is ready.
