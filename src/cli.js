import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseCsv } from './parse.js';
import { checkSequence, dropDuplicates } from './validate.js';
import { FORMATS, REPORTS, runReport } from './reports.js';

const { values, positionals } = parseArgs({
  options: {
    report: { type: 'string', default: 'usage' },
    site: { type: 'string' },
    format: { type: 'string', default: 'table' },
    month: { type: 'string' },
  },
  allowPositionals: true,
});

const [file] = positionals;

if (!file || !Object.hasOwn(REPORTS, values.report) || !Object.hasOwn(FORMATS, values.format)) {
  console.error(
    `usage: node src/cli.js <file.csv> [--report ${Object.keys(REPORTS).join('|')}]` +
      ` [--site <name>] [--month YYYY-MM] [--format ${Object.keys(FORMATS).join('|')}]`,
  );
  process.exit(2);
}

if (values.month !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(values.month)) {
  console.error(`--month must be a month like 2026-11, not "${values.month}"`);
  process.exit(2);
}

const { readings, errors } = parseCsv(readFileSync(file, 'utf8'));
const { unique, conflicts } = dropDuplicates(readings);
const { good, flagged } = checkSequence(unique);

for (const e of errors) console.error(`line ${e.row}: ${e.problem}`);
for (const f of flagged) {
  console.error(`${f.meter} ${f.date}: ${f.reading} is lower than ${f.previous}`);
}

for (const c of conflicts) {
  console.error(`${c.meter} ${c.date}: conflicting reading ${c.reading}`);
}

console.log(runReport(values.report, good, { site: values.site, month: values.month, format: values.format }));
console.error(`${good.length} readings used, ${errors.length + flagged.length + conflicts.length} held back`);
