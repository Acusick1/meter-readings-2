import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = new URL('../src/cli.js', import.meta.url).pathname;
const csvFile = (lines) => {
  const path = join(mkdtempSync(join(tmpdir(), 'meter-readings-')), 'readings.csv');
  writeFileSync(path, lines.join('\n'));
  return path;
};
const runOn = (path, ...args) => spawnSync(process.execPath, [cli, path, ...args], { encoding: 'utf8' });

const file = csvFile(['meter,site,date,reading', 'M1,Depot,2026-11-01,100', 'M1,Depot,2026-12-01,130', 'M2,Office,2026-11-01,5', 'M2,Office,2026-12-01,9']);
const run = (...args) => runOn(file, ...args);

test('the CLI picks the report, site and format from its flags', () => {
  const { status, stdout } = run('--report', 'sites', '--site', 'Office', '--format', 'csv');
  assert.equal(status, 0);
  assert.equal(stdout, 'Site,kWh\nOffice,4\n');
});

test('the CLI refuses an unknown format', () => {
  const { status, stderr } = run('--format', 'xml');
  assert.equal(status, 2);
  assert.match(stderr, /--format table\|csv/);
});

test('every report handles a file with a single reading', () => {
  const single = csvFile(['meter,site,date,reading', 'M1,Depot,2026-11-01,100']);
  const expected = {
    usage: 'Meter,Site,From,To,kWh\nM1,Depot,2026-11-01,2026-11-01,0\n',
    sites: 'Site,kWh\nDepot,0\n',
    monthly: 'Meter,Site,Month,kWh\nM1,Depot,2026-11,0\n',
    missing: 'Meter,Site,Last read\n',
    spikes: 'Meter,Site,Earlier kWh/day,Latest kWh/day\n',
  };
  for (const [report, output] of Object.entries(expected)) {
    const { status, stdout, stderr } = runOn(single, '--report', report, '--format', 'csv');
    assert.equal(status, 0, report);
    assert.equal(stdout, output, report);
    assert.equal(stderr, '1 readings used, 0 held back\n', report);
  }
});
