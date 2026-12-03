// Run from the project root: node scripts/globe/build-surface.mjs
// NASA Blue Marble Next Generation, July 2004. The source covers 360° × 180°.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const source = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg';
const output = new URL('../../public/globe/', import.meta.url);
const response = await fetch(source);
if (!response.ok) throw new Error(`Blue Marble download failed: HTTP ${response.status}`);
const pixels = Buffer.from(await response.arrayBuffer());
const { width, height } = await sharp(pixels).metadata();
if (width !== 21600 || height !== 10800) throw new Error('Unexpected Blue Marble dimensions');
await mkdir(output, { recursive: true });

// 60 pixels per degree. The detail texture includes mainland Spain, both
// archipelagos, the autonomous cities and the surrounding land and sea.
const west = -22, east = 13, south = 24, north = 53;
await sharp(pixels).resize(2048, 1024).webp({ quality: 83 })
  .toFile(fileURLToPath(new URL('blue-marble.webp', output)));
await sharp(pixels).extract({
  left: (west + 180) * 60, top: (90 - north) * 60,
  width: (east - west) * 60, height: (north - south) * 60,
}).resize({ width: 2048 }).webp({ quality: 85 }).toFile(fileURLToPath(new URL('iberia.webp', output)));
