A Vext integration for service discovery, registration and remote configuration from Nacos.

## Use cases and boundaries

An existing Nacos installation can supply service endpoints and remote configuration to a Vext application. The plugin can register the local service at startup and clean up subscriptions during shutdown. Configure namespace and service identity in the host.

## Getting started and compatibility

Install the released package

```sh
npm install @devcodex/nacos@0.3.0
```

Version 0.3.0 requires Node.js 18+ and VextJS ≥0.3.4. Load startup configuration first. In a single process, `ready` registers after the listener starts. Manage cluster registration outside the worker.

Save the fragment as `src/plugins/nacos.ts` in the Vext app. In the host's `config.nacos`, set a reachable `serverAddr` and at least one of `service` for discovery or `config`/`configs` for remote configuration. [Nacos configuration and plugin registration](https://github.com/devcodex-labs/nacos/blob/b94772d4c87f91c7c28dc7458d2b5628ae88211a/README.md#L42-L101)

```ts
import { nacosPlugin } from '@devcodex/nacos';
export default nacosPlugin();
```
