import { byMeter } from './validate.js';

/**
 * Units used per meter between its first and last reading, or, given a
 * `YYYY-MM` month, in that month only (see usageInMonth).
 */
export function usageByMeter(readings, month) {
  if (month !== undefined) return usageInMonth(readings, month);
  return [...byMeter(readings)]
    .map(([meter, list]) => {
      const first = list[0];
      const last = list.at(-1);
      return {
        meter,
        site: last.site,
        from: first.date,
        to: last.date,
        used: round(last.reading - first.reading),
      };
    })
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

/** `YYYY-MM` of a `YYYY-MM-DD` date. */
export function monthOf(date) {
  return date.slice(0, 7);
}

export function round(value) {
  return Math.round(value * 100) / 100;
}

/** Units used per site: the sum of its meters' usage, biggest first. */
export function usageBySite(readings, month) {
  const sites = new Map();
  for (const u of usageByMeter(readings, month)) sites.set(u.site, (sites.get(u.site) ?? 0) + u.used);
  return [...sites]
    .map(([site, used]) => ({ site, used: round(used) }))
    .sort((a, b) => b.used - a.used || a.site.localeCompare(b.site));
}

/**
 * Units used per meter per calendar month: the month's last reading minus the
 * last reading before the month, or minus the month's first reading when the
 * meter has nothing earlier. Months with no readings get no row.
 */
export function usageByMonth(readings, month) {
  if (month !== undefined) return usageInMonth(readings, month);
  const rows = [];
  for (const [meter, list] of byMeter(readings)) {
    let previousMonthEnd = null;
    list.forEach((r, i) => {
      const month = monthOf(r.date);
      const next = list[i + 1];
      if (next && monthOf(next.date) === month) return; // not the month's last
      const start = previousMonthEnd ?? list[0]; // no earlier month: the meter's first reading
      rows.push({ meter, site: r.site, month, from: start.date, to: r.date, used: round(r.reading - start.reading) });
      previousMonthEnd = r;
    });
  }
  return rows.sort((a, b) => a.meter.localeCompare(b.meter) || a.month.localeCompare(b.month));
}

/**
 * Units used per meter in one `YYYY-MM` month, worked out as in usageByMonth.
 * Meters with no reading in the month get no row.
 */
export function usageInMonth(readings, month) {
  return usageByMonth(readings).filter((row) => row.month === month);
}

/**
 * Meters with no reading in the latest month that has any reading at all, or
 * in the given `YYYY-MM` month, judged only on readings up to its end.
 */
export function missingLatestMonth(readings, month) {
  if (month !== undefined) readings = upToEndOf(month, readings);
  const latest = month ?? monthOf(readings.reduce((max, r) => (r.date > max ? r.date : max), ''));
  return [...byMeter(readings)]
    .map(([meter, list]) => ({ meter, site: list.at(-1).site, lastRead: list.at(-1).date }))
    .filter((m) => monthOf(m.lastRead) !== latest)
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

/**
 * Meters whose latest interval used more than twice their earlier average
 * daily use (total use over total days across all earlier intervals). Meters
 * with fewer than three readings have no earlier interval to compare with.
 * Given a `YYYY-MM` month, the latest interval is the one ending with the
 * meter's last reading in that month, and meters not read in it are skipped.
 */
export function spikingMeters(readings, month) {
  if (month !== undefined) readings = upToEndOf(month, readings);
  return [...byMeter(readings)]
    .filter(([, list]) => list.length >= 3)
    .filter(([, list]) => month === undefined || monthOf(list.at(-1).date) === month)
    .map(([meter, list]) => {
      const [first, previous, last] = [list[0], list.at(-2), list.at(-1)];
      return {
        meter,
        site: last.site,
        earlier: perDay(first, previous),
        latest: perDay(previous, last),
      };
    })
    .filter((m) => m.latest > 2 * m.earlier)
    .map((m) => ({ ...m, earlier: round(m.earlier), latest: round(m.latest) }))
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

/** Readings dated in `month` or earlier. */
function upToEndOf(month, readings) {
  return readings.filter((r) => monthOf(r.date) <= month);
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function perDay(from, to) {
  const days = (Date.parse(to.date) - Date.parse(from.date)) / MS_PER_DAY;
  return (to.reading - from.reading) / days;
}
