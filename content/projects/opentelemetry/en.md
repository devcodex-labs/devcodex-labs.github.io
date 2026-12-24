A Node.js integration for HTTP traces, metrics and trace-linked logging.

## Use cases and boundaries

Choose the adapter for your framework. For Vext, SDK/exporter initialization and request-specific instrumentation are separate phases; set service identity and exporter destination deliberately. The application chooses collection scope and the telemetry backend.

## Getting started and compatibility

Install the released package

```sh
npm install @devcodex/opentelemetry@2.2.0
```

Version 2.2.0 declares Node.js `^18.19.0 || >=20.6.0` and a `vextjs` peer of `>=0.2.5`. Use a Node.js version also supported by your Vext host. Save the fragment as `src/plugins/otel.ts` and point it to a running OTLP HTTP collector.

```ts
import { opentelemetryPlugin } from '@devcodex/opentelemetry/vextjs';
export default opentelemetryPlugin({
  serviceName: 'reports-api', endpoint: 'http://127.0.0.1:4318', protocol: 'http'
});
```

When the host enables early SDK startup (`vext.otel.preloadSdk`), set the exported `service.name` with `vext.otel.serviceName` in `package.json`. The SDK Resource is created during preload. The plugin's `serviceName` configures runtime tracer, meter and logger names. [Vext startup and telemetry configuration](https://github.com/devcodex-labs/opentelemetry/blob/af03913e89a7dd595fcfa77e27bd6df0139cdb1f/README.md#vextjs)

Allow the SDK to finish exporting before the process exits. The host is responsible for shutting down any SDK it creates. Check the [adapter lifecycle for your framework](https://github.com/devcodex-labs/opentelemetry#readme).
