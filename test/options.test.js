import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, site, date, reading) => ({ meter, site, date, reading });

const readings = [
  r('M1', 'Depot', '2026-11-01', 100),
  r('M1', 'Depot', '2026-12-01', 130),
  r('M2', 'Office', '2026-10-01', 5),
  r('M2', 'Office', '2026-11-01', 9),
];

test('--site keeps only that site\'s rows', () => {
  assert.equal(
    runReport('usage', readings, { site: 'Office' }),
    ['Meter  Site    From        To          kWh', 'M2     Office  2026-10-01  2026-11-01  4'].join('\n'),
  );
});

test('--site still judges missing against the latest month in the whole file', () => {
  assert.equal(
    runReport('missing', readings, { site: 'Office' }),
    ['Meter  Site    Last read', 'M2     Office  2026-11-01'].join('\n'),
  );
});

test('csv format gives a header row and one line per row', () => {
  assert.equal(
    runReport('sites', readings, { format: 'csv' }),
    ['Site,kWh', 'Depot,30', 'Office,4'].join('\n'),
  );
});

test('csv format quotes cells that need it', () => {
  const quoted = [r('M1', 'Bob\'s "Big" Shed', '2026-11-01', 1), r('M1', 'Bob\'s "Big" Shed', '2026-12-01', 3)];
  assert.equal(
    runReport('sites', quoted, { format: 'csv' }),
    ['Site,kWh', '"Bob\'s ""Big"" Shed",2'].join('\n'),
  );
});
