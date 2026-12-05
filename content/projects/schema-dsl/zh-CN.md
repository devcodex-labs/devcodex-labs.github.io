为 TypeScript 应用定义可复用的字段规则并校验输入。

## 用途与设计边界

在应用边界确定输入结构并校验，再把数据交给业务逻辑。pure 入口提供 DSL 与校验函数，无需安装全局字符串扩展。同一记录规则可在需要相同约束的调用方之间复用。

## 上手与兼容性

正式包安装

```sh
npm install schema-dsl@3.0.5
```

3.0.5 要求 Node.js 18+。将示例保存为 `.mjs`，有效标题输出 `true`，空标题输出 `false`。重复路由、翻译配对和跨文件引用等跨记录约束仍由应用校验。Intent Runtime 3.0.0 精确依赖 Schema DSL 3.0.4。

```js
import { s, validate } from 'schema-dsl/pure';
const titleRecord = s({ title: s('string:3-80!').label('Title') });
console.log(validate(titleRecord, { title: 'Route design' }).valid);
console.log(validate(titleRecord, { title: '' }).valid);
```
