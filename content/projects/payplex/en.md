A small payment-provider contract kernel for local integration design.

## Use cases and boundaries

The released package exposes provider registration, capability inspection and contract helpers. Use it to check how a provider adapter maps input and output locally before making integration decisions. The repository describes a broader payments platform as future work.

## Getting started and compatibility

Install the released package

```sh
npm install payplex@0.0.5
```

Node.js 18+. Version 0.0.5 provides the contract kernel only. It does not deliver real payment processing, payment signatures, accounts, reconciliation or a Vext platform app. The example only inspects named exports.

```js
import { PayPlex, defineProvider } from 'payplex';
console.log(typeof PayPlex, typeof defineProvider);
```
