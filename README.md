# Restoration estimate

A browser-only draft estimator for room-by-room restoration work. It calculates
wall and floor area, linear measurements, and item counts; lets a technician
include or exclude line items and adjust unit rates; and prints the reviewed
itemization.

Measurements must be positive, and item counts must be whole numbers. Invalid
measurements show a validation message instead of a quantity preview.

Live demo: <https://kellystinson007-creator.github.io/repository-/>

## Run locally

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Python 3 is required to
serve the static files; the application itself has no runtime dependencies.

Run the calculation tests with:

```sh
npm test
```

## Scope and limitations

- The estimate is a draft: verify site measurements, repair scope, and company
  rates before sharing it.
- Rates are entered by the technician; no company price list is built in.
- The displayed subtotal is in USD and excludes taxes, overhead and profit,
  depreciation, and other adjustments.
- Draft data stays in the open browser tab and is not saved or sent to a server.
- Print / Save PDF uses the browser's print dialog.
