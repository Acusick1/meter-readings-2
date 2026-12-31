import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSequence } from '../src/validate.js';
import { usageByMeter } from '../src/aggregate.js';
import { REPORTS } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });
const readings = [r('M1', '2026-12-01', 150), r('M1', '2026-11-01', 100), r('M1', '2026-11-15', 90)];
const kwhColumn = (rows) => REPORTS.usage(rows).split('\n').slice(1).map((line) => line.split(/\s+/).at(-1));

test('flags a reading that goes backwards', () => {
  const { good, flagged } = checkSequence(readings);
  assert.equal(good.length, 2);
  assert.equal(flagged[0].previous, 100);
});

test('usage is last minus first', () => {
  assert.equal(usageByMeter(checkSequence(readings).good)[0].used, 50);
});

test('usage report has a heading and a row per meter', () => {
  const lines = REPORTS.usage([r('M1', '2026-11-01', 1), r('M2', '2026-11-01', 2)]).split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Meter\s+Site/);
});

test('usage report prints kWh to one decimal place', () => {
  const rows = [
    r('M1', '2026-11-01', 100), r('M1', '2026-12-01', 112.34),
    r('M2', '2026-11-01', 5), r('M2', '2026-12-01', 5.06),
  ];
  assert.deepEqual(kwhColumn(rows), ['12.3', '0.1']);
});

test('usage report keeps the decimal on whole numbers', () => {
  assert.deepEqual(kwhColumn([r('M1', '2026-11-01', 100), r('M1', '2026-12-01', 112)]), ['12.0']);
});

test('usage report rounds the exact figure once, not an already rounded one', () => {
  // 12.249 is nearer 12.2; rounding it to 12.25 first would print 12.3.
  assert.deepEqual(kwhColumn([r('M1', '2026-11-01', 0), r('M1', '2026-12-01', 12.249)]), ['12.2']);
});

test('usage report rounds an exact half up, despite float error in the subtraction', () => {
  // 112.35 - 100 is 12.349999... in floating point, and 1.15 - 1.1 is 0.0499999...
  const rows = [
    r('M1', '2026-11-01', 100), r('M1', '2026-12-01', 112.35),
    r('M2', '2026-11-01', 1.1), r('M2', '2026-12-01', 1.15),
  ];
  assert.deepEqual(kwhColumn(rows), ['12.4', '0.1']);
});

test('usage report right-aligns the kWh column, heading included', () => {
  const rows = [
    r('M1', '2026-11-01', 0), r('M1', '2026-12-01', 1234.5),
    r('M2', '2026-11-01', 0), r('M2', '2026-12-01', 9.5),
  ];
  // The last 6 characters of each line: the width of the widest figure, 1234.5.
  const ends = REPORTS.usage(rows).split('\n').map((line) => line.slice(-6));
  assert.deepEqual(ends, ['   kWh', '1234.5', '   9.5']);
});
