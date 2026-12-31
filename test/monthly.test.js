import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('a month is its last reading minus the last reading before it', () => {
  const text = runReport('monthly', [
    r('M1', '2026-10-10', 100),
    r('M1', '2026-10-25', 110),
    r('M1', '2026-11-05', 115),
    r('M1', '2026-11-30', 140),
    r('M1', '2027-01-15', 150),
    r('M2', '2026-11-12', 7),
  ]);
  assert.equal(
    text,
    [
      'Meter  Site   Month    kWh',
      // first month: nothing earlier, so measured from the first reading in it
      'M1     Depot  2026-10  10',
      'M1     Depot  2026-11  30',
      // December has no readings, so January carries both months' use
      'M1     Depot  2027-01  10',
      'M2     Depot  2026-11  0',
    ].join('\n'),
  );
});
