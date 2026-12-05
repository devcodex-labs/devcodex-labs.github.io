面向可追溯 RAG 知识工作流的早期设计预览，存储后端可替换。

## 用途与设计边界

公开设计把资料导入、检索、引用与资料变更视为可观察的不同阶段。它描述了可替换的存储适配器边界，以及核对证据和处理过期资料的使用合同。这些内容来自公开设计文档。

## 上手与兼容性

可先阅读中文设计文档。设计流程从界定知识范围、准入资料，到检索支持材料，最后核对引用和资料版本。资料变更后，重新审阅受影响的证据，再决定是否复用回答。SDK 和数据库适配器仍处于设计阶段。 [固定版 0.x 行为约定](https://github.com/devcodex-labs/lorebit/blob/825066417972bb58082fe3d6f44b85cf9238f359/docs/zh/reference/behavior-contract.md) · [固定版用户验收场景](https://github.com/devcodex-labs/lorebit/blob/825066417972bb58082fe3d6f44b85cf9238f359/docs/zh/reference/acceptance-scenarios.md)
