import { usageByMeter } from './aggregate.js';

/** Aligned text table. Columns named in `right` are right-aligned, heading included. */
export function table(headings, rows, { right = [] } = {}) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  const pad = headings.map((heading, i) => (right.includes(heading) ? (cell) => cell.padStart(widths[i]) : (cell) => cell.padEnd(widths[i])));
  return all.map((row) => row.map((cell, i) => pad[i](cell)).join('  ').trimEnd()).join('\n');
}

/**
 * kWh as printed in every report: always one decimal place, such as 12.3 or
 * 12.0. Halves round up. Readings have far fewer than 12 significant digits,
 * so trimming to 12 first removes the float error a subtraction leaves (112.35
 * - 100 is 12.349999...) without moving any real value.
 */
export function formatKwh(value) {
  return (Math.round(Number(value.toPrecision(12)) * 10) / 10).toFixed(1);
}

// Report name -> function taking the trusted readings and returning text.
export const REPORTS = {
  usage(readings) {
    return table(
      ['Meter', 'Site', 'From', 'To', 'kWh'],
      usageByMeter(readings).map((u) => [u.meter, u.site, u.from, u.to, formatKwh(u.used)]),
      { right: ['kWh'] },
    );
  },
};
