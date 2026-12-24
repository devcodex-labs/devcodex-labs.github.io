A Node.js data access layer for MongoDB queries, models and caching.

## Getting started and compatibility

Install the released package

```sh
npm install monsqlize@4.0.1
```

Version 4.0.1 requires Node.js 20.19+. Review the [driver migration notes](https://github.com/devcodex-labs/monSQLize/blob/main/MIGRATION.md) before upgrading from 3.6.0. The evidenced runtime is MongoDB. MySQL and PostgreSQL adapters are separate roadmap items. Run the example as `.mjs` with an existing local MongoDB test database. It prints the matching document from `demo.reports`, or `null` if `slug: 'weekly'` is absent.

```js
import MonSQLize from 'monsqlize';
const store = new MonSQLize({ type: 'mongodb', databaseName: 'demo',
  config: { uri: 'mongodb://127.0.0.1:27017' } });
await store.connect();
try { console.log(await store.collection('reports').findOne({ slug: 'weekly' })); }
finally { await store.close(); }
```

## Use cases and boundaries

Use collection or model entry points to share data access in a Node.js application. Queries keep MongoDB semantics, and an application can configure `writePathPolicy` with `model-only` for selected namespaces to block direct writes. Writes through the Model path use its hooks and defaults. The application owns connection configuration and shutdown. [v3.6.0 write path policy](https://github.com/devcodex-labs/monSQLize/blob/67b9fab03bd627034b10d9ab264962e0def8beae/README.md#write-path-policy)

## Public contribution record

Rocky updated the README release notes pointer for 3.6.0 and published the v3.6.0 release. [GitHub commit and authorship](https://github.com/devcodex-labs/monSQLize/commit/67b9fab03bd627034b10d9ab264962e0def8beae)
