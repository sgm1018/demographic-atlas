/**
 * Author the local globe illustration and silent motion clip. Run from the repository root.
 * Requires Node 22+, ffmpeg on PATH (or FFMPEG_PATH), and the root npm dependencies.
 * Install the projection library locally to this script's folder:
 *   npm install --prefix scripts/cover-art --no-save --no-package-lock d3-geo@3.1.1
 * Then run: node scripts/cover-art/generate.mjs
 *
 * Sources are Natural Earth's public-domain 1:110m land and country outlines. See
 * https://www.naturalearthdata.com/about/terms-of-use/. No build or browser code calls this script.
 * For another edition, set the ISO code, capital longitude/latitude and final camera in
 * featured below. Regenerate both assets and use the printed pin position, translated
 * capital label and corresponding description in src/components/HeroMap.astro.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { geoDistance, geoGraticule, geoOrthographic, geoPath } from 'd3-geo';

const output = new URL('../../src/assets/', import.meta.url);
const source = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/';
const featured = {
  code: 'ESP',
  capital: [-3.7038, 40.4168],
  // D3's three rotation angles and the final radius in SVG units.
  rotation: [20, -22, -10],
  radius: 222,
};
const frameRate = 25;
const lastFrame = 84;
const gridGenerator = geoGraticule().step([20, 20]);
const graticule = gridGenerator();
const gridLines = gridGenerator.lines();

async function naturalEarth(layer) {
  const response = await fetch(source + layer + '.geojson');
  if (!response.ok) throw new Error('Could not read ' + layer + ': HTTP ' + response.status);
  return response.json();
}

const [land, countries] = await Promise.all([
  naturalEarth('ne_110m_land'),
  naturalEarth('ne_110m_admin_0_countries'),
]);
const country = countries.features.find(feature => feature.properties.ADM0_A3 === featured.code);
if (!country) throw new Error('Missing country ' + featured.code);

function ease(time, start, end) {
  const u = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

function projection(time) {
  const turn = ease(time, 0, .97);
  const approach = ease(time, .08, .93);
  return geoOrthographic()
    .rotate([65, -2, 13].map((start, index) => start + (featured.rotation[index] - start) * turn))
    .scale(featured.radius * (.81 + .19 * approach))
    .translate([295, 254])
    .precision(.45);
}

function drawConstruction(time, camera, path) {
  if (time >= .37) return '';
  const centre = camera.invert([295, 254]);
  const settle = ease(time, .005, .28);
  const dots = [];
  for (let lat = -60; lat <= 80; lat += 20) {
    for (let lon = -180; lon < 180; lon += 20) {
      if (geoDistance(centre, [lon, lat]) > 1.53) continue;
      const [x, y] = camera([lon, lat]);
      const offset = (1 - settle) * (.075 + .07 * Math.cos(lon + lat));
      const px = x + (x - 295) * offset;
      const py = y + (y - 254) * offset;
      dots.push(`<circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="1.25"/>`);
    }
  }
  const lines = gridLines.map((line, index) => {
    const d = path(line);
    if (!d) return '';
    const length = path.measure(line);
    const delay = (index % 5) * .016;
    const progress = ease(time, delay - .045, .19 + delay);
    return `<path d="${d}" stroke-dasharray="${length} ${length}" stroke-dashoffset="${length * (1 - progress)}"/>`;
  });
  return `<g fill="none" stroke="#385647" stroke-width=".85" opacity="${.78 * (1-ease(time,.24,.37))}">${lines.join('')}</g>
    <g fill="#a85536" opacity="${.95*(1-ease(time,.13,.34))}">${dots.join('')}</g>`;
}

function draw(time, transparent) {
  const camera = projection(time);
  const path = geoPath(camera).digits(1);
  const coast = path(land);
  const grid = path(graticule);
  const countryPath = path(country);
  const ink = ease(time, .09, .64);
  const landReveal = ease(time, .18, .80);
  const ring = ease(time, .73, .98);
  const r = camera.scale();
  const edge = 295 + r * (2.65 * landReveal - 1.24);
  const radius = r.toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 606 507" width="606" height="507">
    <defs>
      <radialGradient id="ocean" cx="30%" cy="24%" r="80%"><stop stop-color="#446053"/><stop offset=".62" stop-color="#2a493d"/><stop offset="1" stop-color="#18382f"/></radialGradient>
      <linearGradient id="land" x2="1" y2="1"><stop stop-color="#ebe7cb"/><stop offset=".55" stop-color="#c1cbb0"/><stop offset="1" stop-color="#8aa995"/></linearGradient>
      <linearGradient id="sweep" gradientUnits="userSpaceOnUse" x1="${edge-45}" x2="${edge}" y1="0" y2="0"><stop stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
      <linearGradient id="flare" gradientUnits="userSpaceOnUse" x1="${edge-65}" x2="${edge+10}" y1="0" y2="0"><stop stop-color="black"/><stop offset=".6" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
      <mask id="reveal"><rect width="606" height="507" fill="url(#sweep)"/></mask>
      <mask id="scan"><rect width="606" height="507" fill="url(#flare)"/></mask>
      <pattern id="land-ink" width="3.25" height="3.25" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)"><circle cx=".8" cy=".8" r=".57" fill="#29483c"/></pattern>
      <pattern id="ocean-ink" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#eef2db"/></pattern>
      <path id="coast" d="${coast}"/><path id="grid" d="${grid}"/>
      <clipPath id="shore-clip"><use xlink:href="#coast"/></clipPath>
    </defs>
    ${transparent ? '' : '<rect width="606" height="507" fill="#f8f6ef"/>'}
    <g fill="none" stroke="#969e88" stroke-width=".7">
      <circle cx="295" cy="254" r="236" stroke-dasharray="1 4.5"/><path d="M47 254h12m472 0h12M295 6v12m0 472v13"/>
    </g>
    <ellipse cx="295" cy="254" rx="283" ry="78" transform="rotate(-25 295 254)" fill="none" stroke="#b65c42" opacity="${ring}"/>
    <circle cx="295" cy="254" r="${radius}" fill="#e1e6d8" opacity="${.34 + .66 * ease(time,0,.22)}"/>
    <circle cx="295" cy="254" r="${radius}" fill="url(#ocean)" opacity="${ink}"/>
    <circle cx="295" cy="254" r="${radius}" fill="url(#ocean-ink)" opacity="${.34 * ink}"/>
    ${drawConstruction(time,camera,path)}
    <use xlink:href="#grid" fill="none" stroke="#385647" stroke-width=".9" opacity="${.8 * (1-ink)*ease(time,.23,.35)}"/>
    <use xlink:href="#grid" fill="none" stroke="#cad3bc" stroke-width=".7" opacity="${.39*ink}"/>
    <use xlink:href="#coast" fill="none" stroke="#66806c" stroke-width=".85" opacity="${.65*(1-landReveal)*ease(time,.12,.32)}"/>
    <g ${landReveal === 1 ? '' : 'mask="url(#reveal)"'}>
      <use xlink:href="#coast" fill="url(#land)" stroke="#d4d7ba" stroke-width=".65"/>
      <use xlink:href="#coast" fill="url(#land-ink)" opacity=".65"/>
      <use xlink:href="#grid" clip-path="url(#shore-clip)" fill="none" stroke="#486657" stroke-width=".65" opacity=".42"/>
    </g>
    ${landReveal > 0 && landReveal < 1 ? '<use xlink:href="#coast" mask="url(#scan)" fill="none" stroke="#f0b78c" stroke-width="1.8"/>' : ''}
    <path d="${countryPath}" fill="#e6764d" stroke="#fff1d2" stroke-width="1.25" opacity="${ease(time,.78,.96)}"/>
    <circle cx="295" cy="254" r="${radius}" fill="none" stroke="#28493b" stroke-width=".85"/>
  </svg>`;
}

await mkdir(output, { recursive: true });
const still = Buffer.from(draw(1, true));
await sharp(still, { density: 144 }).webp({ lossless: true }).toFile(fileURLToPath(new URL('cover-globe.webp', output)));

// 808 × 676 preserves the same 202:169 aspect ratio as the overlay and static picture.
const width = 808;
const height = 676;
const destination = fileURLToPath(new URL('globe-formation.mp4', output));
const ffmpeg = spawn(process.env.FFMPEG_PATH || 'ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
  '-s', `${width}x${height}`, '-r', String(frameRate), '-i', '-', '-an',
  '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '25',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', destination,
], { stdio: ['pipe','ignore','inherit'] });
const ended = once(ffmpeg, 'exit');
for (let frame = 0; frame <= lastFrame; frame++) {
  const svg = Buffer.from(draw(frame / lastFrame, false));
  const pixels = await sharp(svg, { density: 144 }).resize(width, height).removeAlpha().raw().toBuffer();
  if (!ffmpeg.stdin.write(pixels)) await once(ffmpeg.stdin, 'drain');
}
ffmpeg.stdin.end();
const [exitCode] = await ended;
if (exitCode !== 0) throw new Error('ffmpeg exited ' + exitCode);
console.log('Featured capital pin (SVG units):', projection(1)(featured.capital).map(value => Number(value.toFixed(1))));
