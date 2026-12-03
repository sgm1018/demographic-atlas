// The published boundary paths store ETRS89 / LAEA Europe (EPSG:3035) in
// kilometres, with north up in SVG. Map-fit and island-inset transforms apply
// later, during flat rendering. Work with the original paths here.
const degree = Math.PI / 180;
const flattening = 1 / 298.257222101; // GRS 1980
const e2 = flattening * (2 - flattening);
const eccentricity = Math.sqrt(e2);
const originLat = 52 * degree;
const originLon = 10 * degree;

function authalicQ(sinLat) {
  return (1 - e2) * (sinLat / (1 - e2 * sinLat * sinLat)
    + Math.atanh(eccentricity * sinLat) / eccentricity);
}

const qPole = authalicQ(1);
const radius = 6378.137 * Math.sqrt(qPole / 2);
const sinBeta0 = authalicQ(Math.sin(originLat)) / qPole;
const cosBeta0 = Math.sqrt(1 - sinBeta0 * sinBeta0);
const scale = 6378.137 * Math.cos(originLat)
  / (Math.sqrt(1 - e2 * Math.sin(originLat) ** 2) * radius * cosBeta0);
const latitudeTerms = [
  e2 / 3 + 31 * e2 ** 2 / 180 + 517 * e2 ** 3 / 5040,
  23 * e2 ** 2 / 360 + 251 * e2 ** 3 / 3780,
  761 * e2 ** 3 / 45360,
];

// Inverse ellipsoidal Lambert azimuthal equal-area, EPSG method 9820.
// sin(c)/rho and cos(c) follow directly from sin(c/2) = rho/(2R).
function longitudeLatitude([svgX, svgY]) {
  const east = (svgX - 4321) / scale;
  const north = (-svgY - 3210) * scale;
  const halfChordSquared = (east * east + north * north) / (4 * radius * radius);
  const sinCOverRho = Math.sqrt(1 - halfChordSquared) / radius;
  const cosC = 1 - 2 * halfChordSquared;
  const beta = Math.asin(cosC * sinBeta0 + north * sinCOverRho * cosBeta0);
  const lon = originLon + Math.atan2(east * sinCOverRho, cosC * cosBeta0 - north * sinCOverRho * sinBeta0);
  const lat = beta + latitudeTerms[0] * Math.sin(2 * beta)
    + latitudeTerms[1] * Math.sin(4 * beta) + latitudeTerms[2] * Math.sin(6 * beta);
  return [lon / degree, lat / degree];
}

function readRing(path) {
  const points = [];
  let west = Infinity, east = -Infinity, top = Infinity, bottom = -Infinity;
  for (const match of path.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) {
    const x = Number(match[1]);
    const y = Number(match[2]);
    const previous = points.at(-1);
    if (previous && x === previous[0] && y === previous[1]) continue;
    points.push([x, y]);
    west = Math.min(west, x);
    east = Math.max(east, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (points.length < 3) return null;
  const [x0, y0] = points[0];
  let twiceArea = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    twiceArea += (x - x0) * (nextY - y0) - (nextX - x0) * (y - y0);
  }
  // Quantization to 0.01 km collapses some tiny source rings into lines.
  if (Math.abs(twiceArea) < 1e-8) return null;
  if (points.at(-1)[0] !== x0 || points.at(-1)[1] !== y0) points.push(points[0]);
  return { points, twiceArea, west, east, top, bottom, depth: 0, polygon: null };
}

function containsRing(outer, inner) {
  if (inner.west < outer.west || inner.east > outer.east || inner.top < outer.top || inner.bottom > outer.bottom) return false;
  // Try another vertex when rings touch: a shared vertex alone does not
  // establish containment. The SVG uses even-odd fill for disjoint parts and holes.
  for (const [x, y] of inner.points) {
    let inside = false;
    let onEdge = false;
    for (let i = 1; i < outer.points.length; i++) {
      const [ax, ay] = outer.points[i - 1];
      const [bx, by] = outer.points[i];
      if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by)
        && Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) < 1e-9) {
        onEdge = true;
        break;
      }
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    if (!onEdge) return inside;
  }
  return false;
}

const geometryCache = new WeakMap();

/** Reproject one original [SVG path, bounds] pair into a D3 spherical geometry. */
export function globeGeometry(shape) {
  if (!shape?.[0]) return null;
  if (geometryCache.has(shape)) return geometryCache.get(shape);
  const rings = shape[0].split('Z').map(readRing).filter(Boolean)
    .sort((a, b) => Math.abs(b.twiceArea) - Math.abs(a.twiceArea));
  const polygons = [];
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    for (let j = i - 1; j >= 0; j--) {
      if (containsRing(rings[j], ring)) {
        ring.depth = rings[j].depth + 1;
        ring.polygon = rings[j].polygon;
        break;
      }
    }
    const exterior = ring.depth % 2 === 0;
    // D3 expects clockwise geographic exteriors. The source Y axis is inverted.
    const coords = ring.points.map(longitudeLatitude);
    if ((ring.twiceArea > 0) !== exterior) coords.reverse();
    if (exterior) {
      ring.polygon = [coords];
      polygons.push(ring.polygon);
    } else {
      ring.polygon.push(coords);
    }
  }
  let geometry = null;
  if (polygons.length === 1) geometry = { type: 'Polygon', coordinates: polygons[0] };
  if (polygons.length > 1) geometry = { type: 'MultiPolygon', coordinates: polygons };
  geometryCache.set(shape, geometry);
  return geometry;
}
