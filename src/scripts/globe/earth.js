import { geoDistance, geoGraticule, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo';
import { createEarthSurface } from './earthSurface.js';
import { cameraBasis, createTerritories } from './territories.js';

const worldRequests = new Map();
const radians = Math.PI / 180;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const wrap = longitude => ((longitude + 540) % 360 + 360) % 360 - 180;
const globeCenter = [-29, 27];

export function loadWorldLand(baseUrl = import.meta.env.BASE_URL) {
  const url = baseUrl.replace(/\/?$/, '/') + 'globe/world-land.json';
  if (!worldRequests.has(url)) {
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error(`The globe basemap returned HTTP ${response.status}.`);
      return response.json();
    }).catch(error => {
      worldRequests.delete(url);
      throw error;
    });
    worldRequests.set(url, request);
  }
  return worldRequests.get(url);
}

function frame(bounds, width, height, baseRadius) {
  const [west, south, east, north] = bounds;
  const span = (east >= west ? east - west : east + 360 - west);
  const longitude = wrap(west + span / 2), latitude = (south + north) / 2;
  if (span > 110 || north - south > 95) return { longitude, latitude, zoom: 1.1 };
  const x = 2 * Math.sin(Math.max(.02, span) * radians / 2) * Math.max(.18, Math.cos(latitude * radians));
  const y = 2 * Math.sin(Math.max(.02, north - south) * radians / 2);
  const zoom = Math.min(width * .78 / x, height * .71 / y) / baseRadius;
  return { longitude, latitude, zoom: clamp(zoom, 1, 2000) };
}

function boundsFor(regions) {
  if (!regions.length) return null;
  const first = regions[0].shape;
  let west = first.west, east = west + first.longitudeSpan, south = first.south, north = first.north;
  // Keep islands around the antimeridian adjacent in the chosen longitude interval.
  for (const { shape } of regions.slice(1)) {
    const left = first.longitude + wrap(shape.west - first.longitude);
    west = Math.min(west, left);
    east = Math.max(east, left + shape.longitudeSpan);
    south = Math.min(south, shape.south);
    north = Math.max(north, shape.north);
  }
  return [west, south, east, north];
}

function drawSpace(ctx, width, height) {
  const sky = ctx.createLinearGradient(0, 0, width * .4, height);
  sky.addColorStop(0, '#101f2a');
  sky.addColorStop(.52, '#091721');
  sky.addColorStop(1, '#040d16');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 1; i < 80; i++) {
    const x = width * ((i * .618033989 + (i % 7) * .037) % 1);
    const y = height * ((i * .754877666 + (i % 5) * .089) % 1);
    ctx.fillStyle = i % 9 === 0 ? '#758a98' : '#3a4b59';
    ctx.fillRect(x, y, i % 9 === 0 ? 1.3 : .8, i % 9 === 0 ? 1.3 : .8);
  }
}

export async function createGlobe(canvas, {
  baseUrl = import.meta.env.BASE_URL, onSelect, onHover, onCamera,
  initialView = 'country', countryCode = 'ES', homeBounds = [-9.55, 35.1, 4.5, 44.05],
} = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas rendering is unavailable.');
  const world = await loadWorldLand(baseUrl);
  const background = document.createElement('canvas');
  const baseCtx = background.getContext('2d', { alpha: false });
  const projection = geoOrthographic().precision(.75);
  const path = geoPath(projection, ctx);
  const basePath = geoPath(projection, baseCtx);
  const grids = [30, 10, 2, .5].map(step => geoGraticule().step([step, step]));
  const lines = grids.slice(0, 2).map(grid => grid());
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const events = { signal: lifetime.signal };
  let width = 0, height = 0, dpr = 1, cx = 0, cy = 0, baseRadius = 1;
  let camera = { longitude: globeCenter[0], latitude: globeCenter[1], zoom: 1 };
  let animation = null, frameId = 0, baseDirty = true, destroyed = false, inView = true;
  let firstLayer = true, pendingIntro = false, selected = null, hovered = null;
  let territories = createTerritories([]), territoryBounds = null;
  let maxRasterRadius = 0, rasterized = false;
  let countryTargets = [];
  const countryLabels = new Map(world.features.map(f => [f.properties.isoCode, f.properties.label]));
  const pointers = new Map();
  let gestureDistance = 0, gestureMoved = false, pressStart = null;
  let verticalPagePan = false, canScrollPage = false;

  function invalidate(surfaceChanged = false) {
    if (surfaceChanged) baseDirty = true;
    if (!frameId && !destroyed && inView && !document.hidden) frameId = requestAnimationFrame(render);
  }
  const surface = createEarthSurface(baseUrl, () => invalidate(true));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pixelRatio = clamp(window.devicePixelRatio || 1, 1, 2);
    if (width === rect.width && height === rect.height && pixelRatio === dpr) return;
    width = rect.width;
    height = rect.height;
    dpr = pixelRatio;
    cx = width / 2;
    cy = height / 2;
    baseRadius = Math.min(width, height) * .415;
    background.width = canvas.width = Math.round(width * dpr);
    background.height = canvas.height = Math.round(height * dpr);
    projection.translate([cx, cy]).clipExtent([[0, 0], [width, height]]);
    if (pendingIntro && inView) startIntro();
    invalidate(true);
  }

  function applyCamera(next) {
    camera = { longitude: wrap(next.longitude), latitude: clamp(next.latitude, -89.5, 89.5),
      zoom: clamp(next.zoom, .75, 2000) };
    baseDirty = true;
  }

  function fly(target, duration = 1000) {
    animation = null;
    if (media.matches || !duration) {
      applyCamera(target);
    } else {
      const start = { ...camera };
      animation = { start, target, progress: 0, last: null, duration,
        position: geoInterpolate([start.longitude, start.latitude], [target.longitude, target.latitude]) };
    }
    invalidate(true);
  }

  function home(duration) { fly(frame(homeBounds, width, height, baseRadius), duration); }
  function startIntro() {
    if (!width || !height || !inView || document.hidden) { pendingIntro = true; return; }
    pendingIntro = false;
    if (initialView !== 'world') home(2050);
    else invalidate(true);
  }

  function renderBase(radius) {
    const g = baseCtx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSpace(g, width, height);
    if (radius < Math.hypot(width, height)) {
      const glow = g.createRadialGradient(cx, cy, radius * .97, cx, cy, radius + Math.min(20, radius * .12));
      glow.addColorStop(0, 'rgba(77,170,213,0)');
      glow.addColorStop(.35, 'rgba(93,187,226,.32)');
      glow.addColorStop(1, 'rgba(43,111,172,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, width, height);
    }
    g.save();
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.clip();
    const useThematic = maxRasterRadius > 0 && radius < maxRasterRadius;
    const textured = surface?.draw(g, projection, radius, cx, cy, dpr, useThematic);
    rasterized = Boolean(useThematic && textured);
    if (!textured) {
      const ocean = g.createLinearGradient(0, 0, width, height);
      ocean.addColorStop(0, '#294854');
      ocean.addColorStop(.55, '#123341');
      ocean.addColorStop(1, '#0a202e');
      g.fillStyle = ocean;
      g.fillRect(0, 0, width, height);
    }
    g.beginPath();
    basePath(world);
    if (!textured) { g.fillStyle = '#415955'; g.fill(); }
    g.strokeStyle = camera.zoom < 6 ? 'rgba(200,218,206,.32)' : 'rgba(177,207,200,.29)';
    g.lineWidth = camera.zoom < 6 ? .55 : .8;
    g.stroke();

    let grid;
    if (camera.zoom < 2) grid = lines[0];
    else if (camera.zoom < 10) grid = lines[1];
    else if (camera.zoom < 90) {
      const spanLon = clamp(width / radius / radians / Math.max(.13, Math.cos(camera.latitude * radians)), 2, 80);
      const spanLat = clamp(height / radius / radians, 2, 60);
      const generator = grids[camera.zoom < 25 ? 2 : 3];
      grid = generator.extent([[Math.max(-180, camera.longitude - spanLon), Math.max(-89.5, camera.latitude - spanLat)],
        [Math.min(180, camera.longitude + spanLon), Math.min(89.5, camera.latitude + spanLat)]])();
    }
    if (grid) {
      g.beginPath(); basePath(grid);
      g.lineWidth = .55;
      g.strokeStyle = camera.zoom < 2 ? 'rgba(186,221,219,.26)' : 'rgba(177,205,202,.13)';
      g.stroke();
    }
    if (camera.zoom < 2.4) {
      const shade = g.createRadialGradient(cx - radius * .24, cy - radius * .2, radius * .13, cx, cy, radius);
      shade.addColorStop(0, 'rgba(4,17,26,0)');
      shade.addColorStop(.75, 'rgba(0,10,22,.04)');
      shade.addColorStop(.96, 'rgba(0,8,18,.24)');
      shade.addColorStop(1, 'rgba(116,187,207,.32)');
      g.fillStyle = shade; g.fillRect(0, 0, width, height);
    }
    g.restore();
    if (camera.zoom < 2.5) {
      g.beginPath(); g.arc(cx, cy, radius, 0, 2 * Math.PI);
      g.strokeStyle = 'rgba(159,222,247,.8)'; g.lineWidth = .85; g.stroke();
    }
    baseDirty = false;
    onCamera?.({ ...camera });
  }

  function drawLabels(radius) {
    const placed = [];
    countryTargets = [];
    if (initialView === 'world' && camera.zoom < 5) {
      ctx.font = '600 13px system-ui, sans-serif';
      for (const { id, name, shape } of territories.regions) {
        const anchor = countryLabels.get(id) || [shape.longitude, shape.latitude];
        if (!name || geoDistance(anchor, [camera.longitude, camera.latitude]) >= 1.48) continue;
        const [x, y] = projection(anchor);
        const boxWidth = Math.max(54, ctx.measureText(name).width + 20);
        const right = x + boxWidth + 32 < width - 8;
        const left = right ? x + 26 : x - 26 - boxWidth;
        const top = clamp(y - 36, 10, height - 38);
        if (x < 0 || x > width || y < 0 || y > height || left < 6 ||
          countryTargets.some(t => left < t.right && left + boxWidth > t.left && top < t.bottom && top + 28 > t.top)) continue;
        const endpoint = right ? left : left + boxWidth;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(endpoint, top + 14);
        ctx.strokeStyle = '#f2bd6d'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#ffe4a3'; ctx.fill();
        ctx.fillStyle = 'rgba(7,25,36,.94)'; ctx.fillRect(left, top, boxWidth, 28);
        ctx.strokeStyle = '#d5a861'; ctx.lineWidth = 1; ctx.strokeRect(left, top, boxWidth, 28);
        ctx.fillStyle = '#ffdda3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(name, left + boxWidth / 2, top + 14);
        countryTargets.push({ id, left: left - 3, right: left + boxWidth + 3, top: top - 8, bottom: top + 36 });
        placed.push({ x: left + boxWidth / 2, y: top + 14, half: boxWidth / 2 + 5 });
      }
    }
    function label(name, lon, lat, domestic, emphasis = false) {
      if (!name || geoDistance([lon, lat], [camera.longitude, camera.latitude]) > 1.4) return;
      const [x, y] = projection([lon, lat]);
      if (x < 28 || x > width - 28 || y < 24 || y > height - 23) return;
      ctx.font = emphasis ? '600 13px system-ui, sans-serif' : domestic ? '500 11px system-ui, sans-serif' : '10px ui-monospace, monospace';
      const text = domestic ? name : name.toLocaleUpperCase('en');
      const half = ctx.measureText(text).width / 2 + 5;
      if (x - half < 4 || x + half > width - 4 || placed.some(p => Math.abs(p.x - x) < p.half + half && Math.abs(p.y - y) < 19)) return;
      placed.push({ x, y, half });
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = emphasis ? 4 : 2.8;
      ctx.strokeStyle = 'rgba(8,24,33,.83)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = emphasis ? '#ffe4a3' : domestic ? '#f0f3e7' : '#ccdbd6';
      ctx.fillText(text, x, y);
    }
    const choice = territories.byId.get(selected);
    if (choice) label(choice.name, choice.shape.longitude, choice.shape.latitude, true, true);
    if (territories.regions.length <= 400 && camera.zoom >= 5) {
      for (const region of territories.regions) {
        const s = region.shape;
        if (region.label && s.chord * radius > 34) {
          label(region.name, s.longitude, s.latitude, true);
        }
      }
    }
    for (const country of world.features) {
      const { name, isoCode, rank, label: point } = country.properties;
      if (!point || camera.zoom < 1.8 || rank > Math.min(5, camera.zoom) ||
        territories.byId.has(isoCode) || initialView === 'country' && isoCode === countryCode) continue;
      label(name, ...point, false);
    }
  }

  function render(now) {
    frameId = 0;
    if (!width || !height || !inView || document.hidden || destroyed) return;
    if (animation) {
      const flight = animation;
      if (flight.last != null) flight.progress += Math.min(now - flight.last, 70) / flight.duration;
      flight.last = now;
      const t = Math.min(1, flight.progress);
      const e = t * t * (3 - 2 * t);
      const [longitude, latitude] = flight.position(e);
      applyCamera({ longitude, latitude, zoom: flight.start.zoom * Math.pow(flight.target.zoom / flight.start.zoom, e) });
      if (t >= 1) animation = null;
    }
    const radius = baseRadius * camera.zoom;
    projection.scale(radius).rotate([-camera.longitude, -camera.latitude, 0]);
    if (baseDirty) renderBase(radius);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(background, 0, 0, width, height);
    const view = { ...cameraBasis(camera.longitude, camera.latitude), radius, cx, cy, width, height, path };
    territories.draw(ctx, view, selected, hovered, rasterized);
    drawLabels(radius);
    if (animation) invalidate();
  }

  function setFeatures(features, { fit = false } = {}) {
    territories = createTerritories(features);
    territoryBounds = boundsFor(territories.regions);
    const raster = surface && territories.raster(territoryBounds);
    if (surface && (raster || maxRasterRadius)) surface.setThematic(raster);
    if (raster || maxRasterRadius) baseDirty = true;
    maxRasterRadius = raster?.maxRadius || 0;
    if (!territories.byId.has(hovered)) hovered = null;
    if (!territories.byId.has(selected)) selected = null;
    if (firstLayer && features.length) { firstLayer = false; startIntro(); }
    else if (fit && width && territoryBounds) fly(frame(territoryBounds, width, height, baseRadius));
    invalidate();
  }

  function select(id, { fly: doFly = false } = {}) {
    const region = territories.byId.get(id);
    selected = region ? id : null;
    if (region && doFly) {
      const s = region.shape;
      fly(frame([s.west, s.south, s.east, s.north], width, height, baseRadius), 850);
    }
    invalidate();
  }
  function pick(event) {
    const box = canvas.getBoundingClientRect();
    const point = [event.clientX - box.left, event.clientY - box.top];
    const tag = countryTargets.find(t => point[0] >= t.left && point[0] <= t.right && point[1] >= t.top && point[1] <= t.bottom);
    if (tag) return tag.id;
    if (Math.hypot(point[0] - cx, point[1] - cy) > projection.scale()) return null;
    const position = projection.invert(point);
    return position && territories.pick(...position);
  }
  function hover(id, event) {
    if (hovered !== id) { hovered = id; invalidate(); }
    canvas.style.cursor = pointers.size ? 'grabbing' : id ? 'pointer' : 'grab';
    onHover?.(id, event);
  }
  function zoomBy(factor) {
    animation = null;
    applyCamera({ ...camera, zoom: camera.zoom * factor });
    invalidate();
  }
  function rotate(dx, dy) {
    animation = null;
    const degrees = 1 / (baseRadius * camera.zoom * radians);
    applyCamera({ ...camera,
      longitude: camera.longitude - dx * degrees / Math.max(.18, Math.cos(camera.latitude * radians)),
      latitude: camera.latitude + dy * degrees });
    invalidate();
  }
  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    animation = null;
    if (!pointers.size) {
      gestureMoved = false;
      verticalPagePan = false;
      canScrollPage = event.pointerType === 'touch' && getComputedStyle(canvas).touchAction.includes('pan-y');
      pressStart = [event.clientX, event.clientY];
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gestureDistance = pinchDistance();
    if (pointers.size > 1) { gestureMoved = true; verticalPagePan = false; }
    canvas.setPointerCapture(event.pointerId); hover(null, event);
  }, events);
  canvas.addEventListener('pointermove', event => {
    const old = pointers.get(event.pointerId);
    if (!old) { if (event.pointerType !== 'touch') hover(pick(event), event); return; }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!gestureMoved) {
      const dx = event.clientX - pressStart[0], dy = event.clientY - pressStart[1];
      if (Math.hypot(dx, dy) <= (canScrollPage ? 8 : 4)) return;
      gestureMoved = true;
      verticalPagePan = canScrollPage && Math.abs(dy) > Math.abs(dx);
    }
    if (verticalPagePan) return;
    if (pointers.size === 1) rotate(event.clientX - old.x, event.clientY - old.y);
    else {
      const distance = pinchDistance();
      if (gestureDistance > 0) zoomBy(distance / gestureDistance);
      gestureDistance = distance;
    }
  }, events);
  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!gestureMoved && event.type === 'pointerup') {
      const id = pick(event);
      if (id != null) onSelect?.(id);
    }
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    gestureDistance = pinchDistance();
    hover(null, event);
  }
  canvas.addEventListener('pointerup', release, events);
  canvas.addEventListener('pointercancel', release, events);
  canvas.addEventListener('lostpointercapture', release, events);
  canvas.addEventListener('pointerleave', event => { if (!pointers.size) hover(null, event); }, events);
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 17 : event.deltaMode === 2 ? height : 1);
    zoomBy(Math.exp(clamp(-delta * .0017, -.75, .75)));
  }, { ...events, passive: false });
  function worldView() { fly({ longitude: globeCenter[0], latitude: globeCenter[1], zoom: 1 }, 1150); }
  canvas.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const step = event.shiftKey ? 65 : 28;
    switch (event.key) {
      case 'ArrowLeft': rotate(step, 0); break;
      case 'ArrowRight': rotate(-step, 0); break;
      case 'ArrowUp': rotate(0, step); break;
      case 'ArrowDown': rotate(0, -step); break;
      case '+': case '=': zoomBy(1.4); break;
      case '-': zoomBy(1 / 1.4); break;
      case 'Home': home(); break;
      case 'End': worldView(); break;
      case 'Enter': {
        const id = territories.pick(camera.longitude, camera.latitude);
        if (id != null) onSelect?.(id);
        break;
      }
      default: return;
    }
    event.preventDefault();
  }, events);
  function resume() {
    if (animation) animation.last = null;
    if (pendingIntro && width && inView && !document.hidden) startIntro();
    invalidate();
  }
  const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; if (inView) resume(); });
  const observer = new ResizeObserver(resize);
  visibility.observe(canvas); observer.observe(canvas);
  document.addEventListener('visibilitychange', resume, events);
  media.addEventListener('change', () => { if (media.matches && animation) fly(animation.target, 0); }, events);
  resize();
  return {
    setFeatures, select, resize, zoomBy, home, world: worldView,
    focus() { if (territoryBounds) fly(frame(territoryBounds, width, height, baseRadius)); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frameId);
      lifetime.abort(); observer.disconnect(); visibility.disconnect(); surface?.destroy();
    },
  };
}
