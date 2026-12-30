import { missingLatestMonth, round, spikes, usageByMeter, usageByMonth } from './aggregate.js';

export function table(headings, rows) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

// Report name -> columns ([heading, field]) and a function taking the trusted
// readings and returning one record per row. Every record has a `site`.
export const REPORTS = {
  usage: {
    columns: [['Meter', 'meter'], ['Site', 'site'], ['From', 'from'], ['To', 'to'], ['kWh', 'used']],
    rows: usageByMeter,
  },
  sites: {
    columns: [['Site', 'site'], ['kWh', 'used']],
    rows: usageBySite,
  },
  monthly: {
    columns: [['Meter', 'meter'], ['Site', 'site'], ['Month', 'month'], ['kWh', 'used']],
    rows: usageByMonth,
  },
  missing: {
    columns: [['Meter', 'meter'], ['Site', 'site'], ['Last read', 'lastRead']],
    rows: missingLatestMonth,
  },
  spikes: {
    columns: [['Meter', 'meter'], ['Site', 'site'], ['Earlier kWh/day', 'earlier'], ['Latest kWh/day', 'latest']],
    rows: spikes,
  },
};

export function runReport(name, readings) {
  const { columns, rows } = REPORTS[name];
  return table(
    columns.map(([heading]) => heading),
    rows(readings).map((row) => columns.map(([, field]) => row[field])),
  );
}

function usageBySite(readings) {
  const sites = new Map();
  for (const u of usageByMeter(readings)) sites.set(u.site, (sites.get(u.site) ?? 0) + u.used);
  return [...sites]
    .map(([site, used]) => ({ site, used: round(used) }))
    .sort((a, b) => b.used - a.used || a.site.localeCompare(b.site));
}
