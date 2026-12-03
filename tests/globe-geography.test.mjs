import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { geoArea, geoContains } from 'd3-geo';
import { globeGeometry } from '../src/scripts/spain/globeGeography.js';

test('the official LAEA example converts to 5° E, 50° N', () => {
  const shape = ['M3962.79945,-2999.71885L3963,-2999L3964,-3000Z'];
  const geometry = globeGeometry(shape);
  const nearReference = geometry.coordinates[0].some(([lon, lat]) =>
    Math.abs(lon - 5) < 0.000001 && Math.abs(lat - 50) < 0.000001);
  assert.ok(nearReference);
  assert.equal(globeGeometry(shape), geometry);
});

test('even-odd paths preserve a hole, an island inside it and a detached island', () => {
  // Each ring deliberately has the same source winding and they arrive out of order.
  const path = [
    'M3002,-2002L3008,-2002L3008,-2008L3002,-2008Z',
    'M3011,-2001L3013,-2001L3013,-2003L3011,-2003Z',
    'M3000,-2000L3010,-2000L3010,-2010L3000,-2010Z',
    'M3004,-2004L3005,-2004L3005,-2005L3004,-2005Z',
    'M3001,-2001L3001,-2001Z',
  ].join('');
  const geometry = globeGeometry([path]);
  assert.equal(geometry.type, 'MultiPolygon');
  assert.deepEqual(geometry.coordinates.map(polygon => polygon.length).sort(), [1, 1, 2]);
  assert.ok(geoArea(geometry) > 0 && geoArea(geometry) < 0.00001);
  // Independent EPSG:3035 reference positions produced by PROJ.
  assert.ok(geoContains(geometry, [-5.47016116, 39.88670647])); // mainland
  assert.ok(!geoContains(geometry, [-5.45154708, 39.90806110])); // hole
  assert.ok(geoContains(geometry, [-5.43757940, 39.92407466])); // nested island
  assert.ok(geoContains(geometry, [-5.34621089, 39.91565634])); // detached island
  assert.equal(globeGeometry(['M3001,-2001L3002,-2002L3003,-2003Z']), null);
});

test('provinces contain their capital on the mainland, islands and African coast', async () => {
  const file = new URL('../public/cartografia/provincias.json', import.meta.url);
  const provinces = JSON.parse(await readFile(file, 'utf8'));
  const capitals = {
    '07': [2.65, 39.57], '08': [2.17, 41.385], '15': [-8.41, 43.366],
    '28': [-3.7038, 40.4168], '35': [-15.43, 28.125], '38': [-16.25, 28.465],
    '51': [-5.316, 35.889], '52': [-2.938, 35.292],
  };
  for (const [id, point] of Object.entries(capitals)) {
    const geometry = globeGeometry(provinces[id]);
    assert.ok(geoContains(geometry, point), id);
    assert.ok(!geoContains(geometry, [120, -30]), id);
  }
});
