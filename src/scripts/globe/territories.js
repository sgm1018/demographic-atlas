import { geoBounds, geoContains } from 'd3-geo';

const radians = Math.PI / 180;
const geometryCache = new WeakMap();

function unitVector(lon, lat) {
  const longitude = lon * radians, latitude = lat * radians;
  const parallel = Math.cos(latitude);
  return [parallel * Math.cos(longitude), parallel * Math.sin(longitude), Math.sin(latitude)];
}

function compileRing(ring, bounds) {
  // Choose a subpixel contour at global, country and local scales. Hit tests always
  // use the unmodified geographic rings, including small islands and enclaves.
  const full = new Float32Array((ring.length - 1) * 3);
  const coarse = [], medium = [];
  let previousLon = Infinity, previousLat = Infinity;
  let midLon = Infinity, midLat = Infinity;
  const longitudeFactor = Math.cos(ring[0][1] * radians);
  for (let i = 0; i < ring.length - 1; i++) {
    const [lon, lat] = ring[i];
    bounds[0] = Math.min(lon, bounds[0]); bounds[2] = Math.max(lon, bounds[2]);
    bounds[1] = Math.min(lat, bounds[1]); bounds[3] = Math.max(lat, bounds[3]);
    const parallel = Math.cos(lat * radians);
    const x = parallel * Math.cos(lon * radians), y = parallel * Math.sin(lon * radians), z = Math.sin(lat * radians);
    full[i * 3] = x; full[i * 3 + 1] = y; full[i * 3 + 2] = z;
    if (Math.abs(lon - previousLon) * longitudeFactor + Math.abs(lat - previousLat) >= 0.035) {
      coarse.push(x, y, z);
      previousLon = lon;
      previousLat = lat;
    }
    if (Math.abs(lon - midLon) * longitudeFactor + Math.abs(lat - midLat) >= 0.009) {
      medium.push(x, y, z);
      midLon = lon; midLat = lat;
    }
  }
  const detail = medium.length >= 12 && medium.length < full.length ? new Float32Array(medium) : full;
  return { full, medium: detail, coarse: coarse.length >= 12 && coarse.length < detail.length ? new Float32Array(coarse) : detail };
}

function compile(geometry) {
  const previous = geometryCache.get(geometry);
  if (previous) return previous;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const rings = polygons.flatMap(polygon => polygon.filter(ring => ring.length >= 4).map(ring => compileRing(ring, bounds)));
  let [west, south, east, north] = bounds;
  if (east - west > 180) [[west, south], [east, north]] = geoBounds(geometry);
  const longitudeSpan = east >= west ? east - west : east + 360 - west;
  const longitude = ((west + longitudeSpan / 2 + 540) % 360) - 180;
  const latitude = (south + north) / 2;
  const center = unitVector(longitude, latitude);
  // This bound deliberately overestimates the cap near the poles. It is safe for culling.
  const cap = Math.min(Math.PI, radians * (longitudeSpan + north - south) / 2);
  const shape = {
    geometry, west, south, east, north, longitude, latitude, longitudeSpan,
    center, horizon: Math.sin(Math.min(Math.PI / 2, cap)), chord: 2 * Math.sin(cap / 2),
    rings,
  };
  geometryCache.set(geometry, shape);
  return shape;
}

// Canvas and the raster surface share this exact D3 orthographic camera basis.
export function cameraBasis(longitude, latitude) {
  const [lon, lat] = [longitude * radians, latitude * radians];
  const co = Math.cos(lon), so = Math.sin(lon), ca = Math.cos(lat), sa = Math.sin(lat);
  return { front: [co * ca, so * ca, sa], east: [-so, co, 0], down: [sa * co, sa * so, -ca] };
}

function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function appendShape(ctx, shape, view) {
  const { front, east, down, radius, cx, cy, width, height, path } = view;
  const depth = dot(shape.center, front);
  if (depth < -shape.horizon) return false;
  const centerX = cx + radius * dot(shape.center, east), centerY = cy + radius * dot(shape.center, down);
  const extent = radius * shape.chord;
  if (centerX + extent < 0 || centerY + extent < 0 || centerX - extent > width || centerY - extent > height) return false;
  if (depth < shape.horizon) {
    // D3 clips the visible edge of a polygon that actually intersects the far hemisphere.
    path(shape.geometry);
    return true;
  }
  for (const ring of shape.rings) {
    const points = radius < 1550 ? ring.coarse : radius < 6500 ? ring.medium : ring.full;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      const px = cx + radius * (x * east[0] + y * east[1]);
      const py = cy + radius * (x * down[0] + y * down[1] + z * down[2]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  return true;
}

export function createTerritories(features) {
  const groups = new Map(), byId = new Map();
  for (const { id, geometry, color, name, label = true } of features) {
    if (!geometry?.coordinates?.length) continue;
    const region = { id, shape: compile(geometry), name, label };
    byId.set(id, region);
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(region);
  }
  const regions = [...byId.values()];
  return {
    regions, byId,
    raster(bounds) {
      if (regions.length < 1200 || !bounds) return null;
      const [west, south, east, north] = bounds;
      if (west < -180 || east > 180 || west >= east || south >= north) return null;
      // Cache the national-scale choropleth in geographic space. The surface shader
      // reprojects it as the camera moves; close-up views switch back to vector rings.
      const scale = 2046 / Math.max(east - west, north - south);
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil((east - west) * scale) + 2;
      canvas.height = Math.ceil((north - south) * scale) + 2;
      const g = canvas.getContext('2d');
      if (!g) return null;
      const x = lon => 1 + (lon - west) * scale;
      const y = lat => 1 + (north - lat) * scale;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(25,46,57,.7)';
      g.lineWidth = .55;
      for (const [color, group] of groups) {
        g.fillStyle = color;
        for (const { shape } of group) {
          const polygons = shape.geometry.type === 'Polygon' ? [shape.geometry.coordinates] : shape.geometry.coordinates;
          g.beginPath();
          for (const polygon of polygons) {
            for (const ring of polygon) {
              g.moveTo(x(ring[0][0]), y(ring[0][1]));
              for (let i = 1; i < ring.length; i++) g.lineTo(x(ring[i][0]), y(ring[i][1]));
              g.closePath();
            }
          }
          g.fill('evenodd');
          g.stroke();
        }
      }
      return { canvas, extent: [west - 1 / scale, north + 1 / scale, canvas.width / scale, -canvas.height / scale],
        maxRadius: scale / radians * 1.5 };
    },
    pick(lon, lat) {
      // Exact unprojected hit tests also work for holes, enclaves and islands.
      for (let i = regions.length - 1; i >= 0; i--) {
        const { id, shape } = regions[i];
        if (lat < shape.south || lat > shape.north) continue;
        if (shape.east >= shape.west ? lon < shape.west || lon > shape.east : lon < shape.west && lon > shape.east) continue;
        if (geoContains(shape.geometry, [lon, lat])) return id;
      }
      return null;
    },
    draw(ctx, view, selected, hovered, rasterized = false) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(25,46,57,.9)';
      ctx.lineWidth = regions.length > 700 && view.radius < 12000 ? .26 : .72;
      if (!rasterized) for (const [color, group] of groups) {
        ctx.beginPath();
        for (const region of group) appendShape(ctx, region.shape, view);
        ctx.fillStyle = color;
        ctx.globalAlpha = .86;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.stroke();
      }
      for (const id of new Set([selected, hovered])) {
        const region = byId.get(id);
        if (!region) continue;
        ctx.beginPath();
        if (!appendShape(ctx, region.shape, view)) continue;
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = '#152b34';
        ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = id === selected ? '#ffdd91' : '#f1fffe';
        ctx.stroke();
      }
    },
  };
}
