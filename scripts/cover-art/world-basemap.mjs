// Rebuild the interactive globe's local context layer from public-domain Natural Earth.
// Run with Node from any working directory after installing the project's dependencies.
import { writeFile } from 'node:fs/promises';
import { geoArea } from 'd3-geo';

const source = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_admin_0_countries.geojson';
const response = await fetch(source);
if (!response.ok) throw new Error(`Natural Earth returned HTTP ${response.status}`);
const countries = await response.json();

function polygonCoordinates(polygon) {
  const rings = polygon.map(ring => ring.map(point => point.map(n => Number(n.toFixed(2)))));
  if (geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI) {
    rings.forEach(ring => ring.reverse());
  }
  return rings;
}

const features = countries.features.map(({ properties, geometry }) => ({
  type: 'Feature',
  properties: {
    name: properties.NAME_EN,
    isoCode: properties.ISO_A2_EH !== '-99' ? properties.ISO_A2_EH : properties.ISO_A2,
    label: [properties.LABEL_X, properties.LABEL_Y],
    rank: properties.LABELRANK,
  },
  geometry: {
    type: 'MultiPolygon',
    coordinates: (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(polygonCoordinates),
  },
}));
await writeFile(new URL('../../public/globe/world-land.json', import.meta.url),
  JSON.stringify({ type: 'FeatureCollection', features }) + '\n');
