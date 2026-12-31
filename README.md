# meter-readings

Checks the monthly meter readings before they go to billing, and works out how
much each meter used.

## Usage

    node src/cli.js readings.csv
    node src/cli.js readings.csv --report sites
    node src/cli.js readings.csv --report missing --site Depot --format csv
    node src/cli.js readings.csv --report sites --month 2026-11

Reports, picked with `--report` (default `usage`):

- `usage`: kWh per meter between its first and last reading.
- `sites`: total kWh per site (the sum of its meters' usage), biggest first.
- `monthly`: kWh per meter per calendar month: the last reading in the month
  minus the last reading before it, or minus the month's first reading when
  there is nothing earlier. Months with no readings are left out, so the next
  month that has one carries the gap.
- `missing`: meters with no reading in the latest month in the file, with the
  date each was last read.
- `spikes`: meters whose latest interval's average daily use is more than
  double their average daily use before it (total kWh over total days across
  all earlier intervals). Meters with fewer than three readings are skipped.

Options that work with any report:

- `--site <name>`: only rows for that site. Reports are still worked out from
  the whole file, so `missing` uses the file's latest month, not the site's.
- `--month YYYY-MM`: only that month, such as `--month 2026-11`. `usage`,
  `sites` and `monthly` give the month's kWh, worked out as in `monthly` (so
  `usage`'s From date can be the last reading before the month). `missing`
  lists meters not read in that month, and `spikes` looks at intervals ending
  in it; both ignore readings after it. Meters with no reading in the month get
  no row from `usage`, `monthly` or `spikes`. A month that isn't a real
  `YYYY-MM` month is an error.
- `--format csv`: CSV instead of the aligned table (`--format table`, the
  default).

The file is CSV with a header: `meter,site,date,reading`. Dates are
`YYYY-MM-DD`, readings are the cumulative figure on the dial (kWh).

Rows that don't parse are reported on stderr and skipped. A reading lower than
the one before it for the same meter is flagged and left out of the totals.

Two different readings for one meter on the same day are both held back.

Reports only use the readings that weren't held back.

## Tests

    npm test
