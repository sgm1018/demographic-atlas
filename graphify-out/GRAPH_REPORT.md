# Graph Report - demographic-atlas  (2026-12-03)

## Corpus Check
- 56 files · ~61,944 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: .css 3, (none) 2, .csv 1)

## Summary
- 296 nodes · 514 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7fbb0166`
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
- vercel.json
- tsconfig.json

## God Nodes (most connected - your core abstractions)
1. `initializeExplorer()` - 66 edges
2. `createGlobe()` - 26 edges
3. `redraw()` - 16 edges
4. `showDetail()` - 13 edges
5. `drawMap()` - 12 edges
6. `href()` - 11 edges
7. `invalidate()` - 11 edges
8. `showTooltip()` - 10 edges
9. `loadGlobe()` - 8 edges
10. `metricRow()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `renderBase()` --indirect_call--> `projection()`  [INFERRED]
  src/scripts/globe/earth.js → scripts/cover-art/generate.mjs
- `GET()` --calls--> `href()`  [EXTRACTED]
  src/pages/robots.txt.ts → src/lib/urls.ts
- `createGlobe()` --calls--> `createEarthSurface()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/earthSurface.js
- `createGlobe()` --calls--> `cameraBasis()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/territories.js
- `createGlobe()` --calls--> `createTerritories()`  [EXTRACTED]
  src/scripts/globe/earth.js → src/scripts/globe/territories.js

## Import Cycles
- None detected.

## Communities (11 total, 1 thin omitted)

### Community 0 - "SiteLayout.astro"
Cohesion: 0.06
Nodes (24): ../assets/globe-formation.mp4?url, figure, madrid, replay, video, balances, rows, signedCount (+16 more)

### Community 1 - "package.json"
Cohesion: 0.08
Nodes (28): [owner, name], repository, dependencies, astro@7.4.14, @astrojs/sitemap@3.7.7, d3-dsv@3.0.2, d3-geo@3.1.2, @fontsource/instrument-serif@5.3.0 (+20 more)

### Community 2 - "generate.mjs"
Cohesion: 0.08
Nodes (20): country, destination, draw(), drawConstruction(), ease(), ended, featured, ffmpeg (+12 more)

### Community 3 - "boot.js"
Cohesion: 0.12
Nodes (13): atlas, base, explorer, loading, message, progress, retry, store (+5 more)

### Community 4 - "createGlobe"
Cohesion: 0.12
Nodes (34): figure, toggle, boundsFor(), clamp(), createGlobe(), applyCamera(), drawLabels(), fly() (+26 more)

### Community 5 - "initializeExplorer"
Cohesion: 0.08
Nodes (55): ageLabel(), initializeExplorer(), absolutePalette(), applyZoom(), cell(), color(), config(), display() (+47 more)

### Community 6 - "globeGeography.js"
Cohesion: 0.17
Nodes (9): containsRing(), cosBeta0, eccentricity, geometryCache, globeGeometry(), latitudeTerms, longitudeLatitude(), qPole (+1 more)

### Community 7 - "deploy"
Cohesion: 0.07
Nodes (28): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, permissions (+20 more)

### Community 8 - "territories.js"
Cohesion: 0.43
Nodes (6): appendShape(), compile(), compileRing(), dot(), geometryCache, unitVector()

### Community 12 - "tsconfig.json"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, exclude, extends, include

## Knowledge Gaps
- **2 isolated node(s):** `../assets/globe-formation.mp4?url`, `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 120 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initializeExplorer()` connect `initializeExplorer` to `boot.js`?**
  _High betweenness centrality (0.284) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `createGlobe()` (e.g. with `release()` and `resize()`) actually correct?**
  _`createGlobe()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `../assets/globe-formation.mp4?url`, `astro/tsconfigs/strict` to the rest of the system?**
  _2 weakly-connected nodes found - possible missing edges._
- **Should `SiteLayout.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.0596078431372549 - nodes in this community are weakly interconnected._
- **Why does `d3-geo` connect `package.json` to `territories.js`, `generate.mjs`, `createGlobe`, `globeGeography.js`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `loadGlobe()` connect `initializeExplorer` to `createGlobe`, `globeGeography.js`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._