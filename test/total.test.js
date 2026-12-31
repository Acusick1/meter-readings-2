import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORTS } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('total is one line with the kWh used across all meters', () => {
  const readings = [
    r('M1', '2026-11-01', 100), r('M1', '2026-12-01', 150), // 50
    r('M2', '2026-11-01', 10), r('M2', '2026-12-01', 40.25), // 30.25
  ];
  assert.equal(REPORTS.total(readings), 'Total kWh: 80.25');
});

test('a meter with a single reading counts as 0 in the total', () => {
  const readings = [r('M1', '2026-11-01', 100), r('M1', '2026-12-01', 150), r('M2', '2026-11-01', 999)];
  assert.equal(REPORTS.total(readings), 'Total kWh: 50');
});

test('total of no readings is 0', () => {
  assert.equal(REPORTS.total([]), 'Total kWh: 0');
});
