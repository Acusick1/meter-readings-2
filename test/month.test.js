import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, site, date, reading) => ({ meter, site, date, reading });

// M1 is read every month, M2 skips November, M3 is first read in November.
const readings = [
  r('M1', 'Depot', '2026-10-31', 100),
  r('M1', 'Depot', '2026-11-10', 110),
  r('M1', 'Depot', '2026-11-30', 130),
  r('M1', 'Depot', '2026-12-30', 190),
  r('M2', 'Depot', '2026-10-01', 50),
  r('M2', 'Depot', '2026-12-01', 80),
  r('M3', 'Office', '2026-11-15', 7),
  r('M3', 'Office', '2026-11-25', 12),
];
const nov = (report) => runReport(report, readings, { month: '2026-11', format: 'csv' });

test('--month keeps only that month\'s rows of the monthly report', () => {
  assert.equal(nov('monthly'), ['Meter,Site,Month,kWh', 'M1,Depot,2026-11,30', 'M3,Office,2026-11,5'].join('\n'));
});

test('--month gives usage from the last reading before the month to the month\'s last reading', () => {
  assert.equal(
    nov('usage'),
    ['Meter,Site,From,To,kWh', 'M1,Depot,2026-10-31,2026-11-30,30', 'M3,Office,2026-11-15,2026-11-25,5'].join('\n'),
  );
});

test('--month totals each site\'s usage in that month', () => {
  assert.equal(nov('sites'), ['Site,kWh', 'Depot,30', 'Office,5'].join('\n'));
});

test('--month lists meters with no reading in that month, with their last reading before it', () => {
  const withLateMeter = [...readings, r('M4', 'Office', '2026-12-05', 1)];
  assert.equal(
    runReport('missing', withLateMeter, { month: '2026-11', format: 'csv' }),
    ['Meter,Site,Last read', 'M2,Depot,2026-10-01'].join('\n'),
  );
});

test('--month finds spikes in intervals ending that month, ignoring later readings', () => {
  const spiky = [
    // 1 kWh/day in October, 3 in November, then back to 1/3 in December.
    r('M5', 'Depot', '2026-10-01', 0),
    r('M5', 'Depot', '2026-10-31', 30),
    r('M5', 'Depot', '2026-11-30', 120),
    r('M5', 'Depot', '2026-12-30', 130),
    // Spiked in October and was not read in November.
    r('M6', 'Depot', '2026-09-01', 0),
    r('M6', 'Depot', '2026-09-11', 10),
    r('M6', 'Depot', '2026-10-01', 100),
  ];
  assert.equal(
    runReport('spikes', spiky, { month: '2026-11', format: 'csv' }),
    ['Meter,Site,Earlier kWh/day,Latest kWh/day', 'M5,Depot,1,3'].join('\n'),
  );
});
