import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { csvFormatRows, dsvFormat } from 'd3-dsv';

const headings = [
  'INE code', 'Municipality', 'Province', 'Autonomous community code', 'District ID',
  'District', 'Source', 'Overlap share', 'Second overlap share', 'Note',
];
const terms = new Map([
  ['MAPA · comarca agraria', 'MAPA agricultural district'],
  ['Burgos · delimitación propia provisional', 'Provisional Burgos district'],
  ['Ciudad autónoma', 'Autonomous city'],
  ['Delimitación de trabajo', 'Working district boundary'],
  ['Solape parcial; única comarca intersectada', 'Partial overlap; only intersecting district'],
  ['', ''],
]);

export async function GET() {
  const file = resolve('public/documentacion/adscripcion_comarcal_Espana.csv');
  const text = await readFile(file, 'utf8');
  const rows = dsvFormat(';').parseRows(text).slice(1);
  for (const row of rows) {
    // Keep official identifiers, place names and both overlap measures verbatim.
    for (const column of [6, 9]) {
      if (!terms.has(row[column])) throw new Error(`Unknown district source or note: ${row[column]}`);
      row[column] = terms.get(row[column]);
    }
  }
  return new Response('\uFEFF' + csvFormatRows([headings, ...rows]) + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
