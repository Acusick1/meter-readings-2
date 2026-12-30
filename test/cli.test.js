import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = new URL('../src/cli.js', import.meta.url).pathname;
const file = join(mkdtempSync(join(tmpdir(), 'meter-readings-')), 'readings.csv');
writeFileSync(
  file,
  ['meter,site,date,reading', 'M1,Depot,2026-11-01,100', 'M1,Depot,2026-12-01,130', 'M2,Office,2026-11-01,5', 'M2,Office,2026-12-01,9'].join('\n'),
);
const run = (...args) => spawnSync(process.execPath, [cli, file, ...args], { encoding: 'utf8' });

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
