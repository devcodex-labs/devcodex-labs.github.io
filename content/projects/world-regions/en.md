Look up administrative regions in Node.js and keep retrieved records in SQLite.

## Getting started and compatibility

Install the public package with Node.js 24.15.0 or later in the 24.x series.

```sh
npm install @devcodex/world-regions@1.0.4
```

The package supports ESM and CommonJS. This offline example reads the bundled country and territory snapshot and closes the local SQLite instance when finished.

```js
import { createRegions } from '@devcodex/world-regions'
const regions = createRegions({ offline: true })
try {
  const { items } = await regions.listCountries({ language: 'en' })
  console.log(items.find(item => item.countryCode === 'CA'))
} finally {
  await regions.close()
}
```

## Use cases and boundaries

Use the region IDs to list children, search names and validate a selection against a requested scope. A library instance reuses records from its SQLite database. An online query for a range that has not been stored needs external data access, and coverage depends on available source evidence. Check the returned coverage and selection status before storing a choice for a business workflow. [Pinned English usage guide](https://github.com/devcodex-labs/world-regions/blob/613a97534995710c91d8fda56ca4966f485cfcdd/README.en.md)
