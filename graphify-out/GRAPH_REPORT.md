# Graph Report - demographic-atlas  (2026-12-03)

## Corpus Check
- 54 files · ~61,585 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: .css 3, (none) 2, .csv 1)

## Summary
- 289 nodes · 506 edges · 10 communities
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3f4878f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- SiteLayout.astro
- package.json
- generate.mjs
- boot.js
- createGlobe
- initializeExplorer
- globeGeography.js
- deploy
- territories.js
- tsconfig.json

## God Nodes (most connected - your core abstractions)
1. `initializeExplorer()` - 66 edges
2. `createGlobe()` - 26 edges
3. `redraw()` - 16 edges
4. `showDetail()` - 13 edges
5. `drawMap()` - 12 edges
6. `invalidate()` - 11 edges
7. `href()` - 11 edges
8. `showTooltip()` - 10 edges
9. `metricRow()` - 8 edges
10. `loadGlobe()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `renderBase()` --indirect_call--> `projection()`  [INFERRED]
  src/scripts/globe/earth.js → scripts/cover-art/generate.mjs
- `createGlobe()` --calls--> `createTerritories()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/territories.js
- `setFeatures()` --calls--> `createTerritories()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/territories.js
- `GET()` --calls--> `href()`  [EXTRACTED]
  src/pages/robots.txt.ts → src/lib/urls.ts
- `createGlobe()` --calls--> `createEarthSurface()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/earthSurface.js

## Import Cycles
- None detected.

## Communities (10 total, 0 thin omitted)

### Community 0 - "SiteLayout.astro"
Cohesion: 0.06
Nodes (24): ../assets/globe-formation.mp4?url, figure, madrid, replay, video, balances, rows, signedCount (+16 more)

### Community 1 - "package.json"
Cohesion: 0.09
Nodes (23): [owner, name], repository, dependencies, astro@7.4.14, @astrojs/sitemap@3.7.7, d3-dsv@3.0.2, @fontsource/instrument-serif@5.3.0, @fontsource/source-sans-3@5.3.1 (+15 more)

### Community 2 - "generate.mjs"
Cohesion: 0.11
Nodes (19): devDependencies, sharp@0.35.6, sharp, country, destination, draw(), drawConstruction(), ease() (+11 more)

### Community 3 - "boot.js"
Cohesion: 0.12
Nodes (13): atlas, base, explorer, loading, message, progress, retry, store (+5 more)

### Community 4 - "createGlobe"
Cohesion: 0.12
Nodes (33): figure, toggle, boundsFor(), clamp(), createGlobe(), applyCamera(), drawLabels(), fly() (+25 more)

### Community 5 - "initializeExplorer"
Cohesion: 0.08
Nodes (55): ageLabel(), initializeExplorer(), absolutePalette(), applyZoom(), cell(), color(), config(), display() (+47 more)

### Community 6 - "globeGeography.js"
Cohesion: 0.10
Nodes (15): d3-geo@3.1.2, d3-geo, features, polygonCoordinates(), headings, terms, containsRing(), cosBeta0 (+7 more)

### Community 7 - "deploy"
Cohesion: 0.08
Nodes (26): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, permissions (+18 more)

### Community 8 - "territories.js"
Cohesion: 0.39
Nodes (7): appendShape(), compile(), compileRing(), createTerritories(), dot(), geometryCache, unitVector()

### Community 12 - "tsconfig.json"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, exclude, extends, include

## Knowledge Gaps
- **2 isolated node(s):** `../assets/globe-formation.mp4?url`, `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 118 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initializeExplorer()` connect `initializeExplorer` to `boot.js`?**
  _High betweenness centrality (0.296) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `createGlobe()` (e.g. with `release()` and `resize()`) actually correct?**
  _`createGlobe()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `../assets/globe-formation.mp4?url`, `astro/tsconfigs/strict` to the rest of the system?**
  _2 weakly-connected nodes found - possible missing edges._
- **Should `SiteLayout.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.0596078431372549 - nodes in this community are weakly interconnected._
- **Why does `d3-geo` connect `globeGeography.js` to `territories.js`, `package.json`, `generate.mjs`, `createGlobe`?**
  _High betweenness centrality (0.194) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09116809116809117 - nodes in this community are weakly interconnected._
- **Why does `loadGlobe()` connect `initializeExplorer` to `createGlobe`, `globeGeography.js`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._