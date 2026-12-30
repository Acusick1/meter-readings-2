import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('spikes lists meters whose latest interval is more than double their earlier daily use', () => {
  const text = runReport('spikes', [
    // 1/day, 1/day, then 2.5/day: a spike
    r('M1', '2026-01-01', 0),
    r('M1', '2026-01-11', 10),
    r('M1', '2026-01-21', 20),
    r('M1', '2026-01-23', 25),
    // 1/day, 1/day, then exactly 2/day: not more than double
    r('M2', '2026-01-01', 0),
    r('M2', '2026-01-11', 10),
    r('M2', '2026-01-21', 20),
    r('M2', '2026-01-26', 30),
    // only two readings: skipped however big the jump
    r('M3', '2026-01-01', 0),
    r('M3', '2026-01-02', 1000),
    // 10 kWh over the first day then nothing for nine: 1/day over the earlier
    // ten days (not the 5/day you'd get averaging the two intervals' rates)
    r('M4', '2026-01-01', 0),
    r('M4', '2026-01-02', 10),
    r('M4', '2026-01-11', 10),
    r('M4', '2026-01-12', 13),
  ]);
  assert.equal(
    text,
    [
      'Meter  Site   Earlier kWh/day  Latest kWh/day',
      'M1     Depot  1                2.5',
      'M4     Depot  1                3',
    ].join('\n'),
  );
});
