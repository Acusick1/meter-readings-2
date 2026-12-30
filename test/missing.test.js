import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('missing lists meters with no reading in the latest month, and when they were last read', () => {
  const text = runReport('missing', [
    r('M1', '2026-11-03', 1),
    r('M1', '2026-12-02', 2),
    r('M2', '2026-10-01', 1),
    r('M2', '2026-11-20', 2),
    r('M3', '2026-12-31', 5),
  ]);
  assert.equal(text, ['Meter  Site   Last read', 'M2     Depot  2026-11-20'].join('\n'));
});
