A published manifest that describes proposed Node.js communication channels.

## Use cases and boundaries

The current root export gives a host a machine-readable description of request, SSE, RPC and socket channels and their intended integration. Use the manifest to inspect channel descriptors while keeping transport choices in your application.

## Getting started and compatibility

Install the released package

```sh
npm install commflow@0.0.2
```

Node.js 20+. The released 0.0.2 package contains the manifest surface. Runtime clients for these four channels remain planned. The example reads metadata and does not make a network request.

```js
import { createCommflowManifest } from 'commflow';
const manifest = createCommflowManifest();
console.log(manifest.descriptors.map(channel => [channel.name, channel.streaming]));
```
