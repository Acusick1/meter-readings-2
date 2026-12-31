# meter-readings

Checks the monthly meter readings before they go to billing, and works out how
much each meter used.

## Usage

    node src/cli.js readings.csv
    node src/cli.js readings.csv --report usage
    node src/cli.js readings.csv --report total

Reports, picked with `--report` (default `usage`):

- `usage`: kWh per meter between its first and last reading.
- `total`: one line with the kWh used across all meters in the file, such as
  `Total kWh: 80.25`. A meter with a single reading counts as 0.

The file is CSV with a header: `meter,site,date,reading`. Dates are
`YYYY-MM-DD`, readings are the cumulative figure on the dial (kWh).

Rows that don't parse are reported on stderr and skipped. A reading lower than
the one before it for the same meter is flagged and left out of the totals.

Two different readings for one meter on the same day are both held back.

## Tests

    npm test
