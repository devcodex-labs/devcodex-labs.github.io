# DevCodex Labs 官网建设 · 技术方案 V1.1（冻结技术选型）

| 项目 | 内容 |
| --- | --- |
| 需求编号 | DEV-CODEX-SITE-V1 |
| 技术方案状态 | 维护者确认 T00-R02 最终裁定；技术选型冻结，T01 已授权 |
| 日期 | 2026-12-04 |
| 需求基线 | `devcodex-labs-site-requirements-v1.1.md`，已确认无数据库、Git + Markdown、博客 P0、VextJS |
| 视觉基线 | `devcodex-design-d33.html`（D3.3 已确认；渐变卡片 Hover 为实施补充） |
| 现有公开入口 | https://devcodex-labs.github.io/ |
| 维护模式 | 单人维护，允许开源贡献；develop 开发验证，main 为交付基线；T01 仅本地提交，未经确认不推送触发发布、不合并 main、不发布 |
| 唯一生产生成路线 | VextJS 2.1.0 + 构建期 SSR 快照导出 + GitHub Pages；无数据库、无常驻 Node.js 生产服务 |

本文在已确认技术方案 V1.0 上进行定向修订，冻结 T00、T00-R01 与 T00-R02 验证支持的技术选型；保留需求 V1.1 的产品范围和 D3.3 视觉基线。需求文件中的旧 D3/D3.1 视觉引用以及 Sites/Node/静态候选部署描述，以本次已获确认的 D3.3 和唯一生产生成路线为准。本次用户授权仅覆盖 T01 工程基础建设、develop 分支自审验证及提交；不授权 T02 及以后阶段、合并 main、远端发布或更改 Pages 设置。

**版本变更范围：** 锁定 VextJS 正式版本；将原生预渲染和 Sites 从生产候选路线移除；明确 SSR 快照导出、路径保护、真实 URL/SEO 和发布隔离门禁；补充 T00-R02 验证证据与限制。不降低原有博客、双语、视觉、交互及公开内容准确性要求。

## 1. 已确认的范围及设计原则

- 网站是独立技术实验室、组织项目门户、个人技术作品集和技术博客，不包装为大型公司。
- 实际采用 VextJS 的全栈能力，保留单一路由与服务模型；默认英文、简体中文可切换，默认深色主题，浅色为主动切换选项。
- 首版完成首页、项目中心、项目详情、博客列表、博客详情、创始人/关于、技术生态；补足博客分类/标签/专题归档、分页、错误页及内容导航。
- 内容以 Git 管理的 Markdown、JSON、静态资源为准；不引入数据库、Redis、CMS、后台、账号、评论、在线编辑器、支付、MCP 服务或另一个 Agent 运行时。
- D3.3 的风格、构图及关键交互不得擅自重构。原型只是视觉参考和交互契约，不能把积累了多版覆盖规则的单文件 CSS/JS 或模拟数据直接当作正式实现。
- 项目数量、许可、版本、性能、兼容性和个人贡献均应有来源。公开仓库不等于开放许可，源码版本不等于正式发布版本，概念演示不等于实际执行。
- 单人长期维护优先。除必要的预检、内容编译、发布和测试脚本外，不为低频内容站开发独立基础设施。

## 2. 已验证技术选型与证据边界

T00 通过 npm 官方 registry 核验 `vextjs@2.1.0` 为正式发布的 `latest`，发布包与应用 lockfile 完整性一致；本机实测 Node.js `24.22.2`、npm `11.19.1`。使用正式版本脚手架、TypeScript、Native、React 完成真实构建、SSR、HTML/JSON/404、资源、hydration 与静态快照验证。SSR 停止后，三页静态样本、深链刷新、404 及交互仍然可用。T00 最终 47 条 HTTP、资产、产物及清理检查通过（包括重复资产与清理检查，并非 47 个独立业务功能）。

T00-R01 独立复审对 42 条 HTTP 正文重新计算 SHA-256，均一致；首轮 42 PASS / 3 FAIL，最终复测及清理通过。复审指出原生预渲染单路由探针不等于完整网站生成，构建时直接渲染页面参数、不执行路由 handler；静态样本的完整页面来自 SSR 快照，使用普通 HTML 链接而非依赖 Vext 增强导航协议。

T00-R02 专项补证通过原生构建生成 10 个双语内容页面，实际验证了参数化项目和 Markdown 博客正文、直接访问与刷新、普通链接和语言切换、React 计数交互及 15 个公开资源；隔离 Headless Chrome 正常页面未发现 hydration/JS 错误，26 项浏览器导航与交互操作有记录，无 Vext SSR 运行时参与。HTTP/内容断言 141 PASS / 68 FAIL；5 个中文页面的文档 lang 与 hydration locale 仍为 en-US，4 个第二 slug 页面复用第一 slug 的 title、description、hreflang，9 个非根 canonical 需统一尾斜杠。尾斜杠问题并非原生预渲染独有。原生能力并非完全不可用，但未满足此次网站双语/逐页 SEO 门禁。经用户确认，**唯一生产生成路线为正常 VextJS SSR 在构建阶段的站点专用快照导出，部署 GitHub Pages**。不再维护原生预渲染生产方案，不修改 VextJS 核心框架以满足本网站。

| 项目 | 冻结选型 | 理由及限制 |
| --- | --- | --- |
| 应用框架 | `vextjs@2.1.0`，Native adapter | 官方全栈模板、正式 npm 发布包；锁定精确版本与 lockfile |
| 语言 | TypeScript + React（VextJS 官方全栈模板） | 路由与页面共享类型；不增加第二套 React 框架或 React Router |
| Node.js / npm | 优先复用实测 Node `24.22.2` / npm `11.19.1` | Vext engines `^20.19.0 || >=22.12.0`；原 V1.0 的 22.x 为建议值，若选择 22.x 须实际验证；T01 记录最终运行版本并保持 CI 一致，不改全局环境 |
| 构建 | VextJS 原生构建工具链、npm lockfile、站点专用导出 | 正常 `res.render()` 输出 HTML；不另引 Next.js、Nuxt、Vite 应用骨架或通用 SSG |
| 生产托管 | GitHub Pages（现有组织站点根域名） | 只部署静态产物，Node.js 仅用于开发/构建/测试；真实线上部署尚未获授权 |
| 样式 | CSS variables、局部组件样式、统一 tokens | 保持 D3.3；不复制多轮冲突 CSS 或引入大型 UI 组件库 |
| 动效 | CSS transition / keyframes、IntersectionObserver、必要的 React 状态 | 保留减少动效、暂停、可见性及键盘反馈 |
| 内容校验 | schema-dsl（实际发布版本核验）及少量跨记录规则 | T02 按实际契约锁定必要依赖，不引入第二套同类校验框架 |
| Markdown | unified/remark/rehype 生态，GFM、严格 sanitize；Front Matter 安全解析 | 构建/服务端处理；具体最小依赖集在 T02 锁定 |
| 代码高亮 | 构建时高亮，例如 Shiki，按实际开销选定 | 浏览器加载高亮 HTML/CSS 与复制交互 |
| Mermaid | 优先构建时安全 SVG；必要时按需严格安全模式渲染 | 禁止任意脚本、HTML 标签、外链资源或交互执行；可访问说明与源代码回退 |
| 数学公式 | 按文章需求启用 KaTeX 的安全构建渲染 | 有公式才加载对应样式；禁用不可信扩展及宏 |
| 搜索 | 本地生成轻量双语索引，浏览器按需加载 | 无需外部 API、向量库或独立搜索服务 |
| 测试 | VextJS testing、Vitest（按实际必要性）、Playwright | 纯逻辑、真实 SSR HTTP、静态产物、跨浏览器端到端 |

不要求为了展示组织生态而强行调用 monSQLize、cacheHub、FlowKit、Knowkit 等产品。VextJS 发布包中存在数据库相关传递依赖，不等同于本站启用数据库。本网站不配置数据库/Redis/Session 等运行时业务服务。

**未验证边界：** T00 快照导出只覆盖最小样本，正式网站的完整 SSR 导出、内容编译、D3.3 还原和 SEO 必须在实施阶段验收。GitHub Pages 与 Sites 的实际候选站点部署未执行；Sites 当前 Node SSR 构建不符合 Worker fetch 入口契约，不再作为本网站生产方案。不得将原生预渲染失败误报为整个 VextJS 框架失败，也不得将本地通过误报为上线成功。

## 3. 架构与职责边界

```mermaid
flowchart TB
  G[Git: 经批准的内容与代码] --> C[内容校验与编译]
  H[GitHub: 公开元信息快照] --> C
  C --> M[不可变内容 manifest / HTML / 搜索索引 / 资源]
  M --> S[VextJS Services]
  S --> R[VextJS Routes]
  R --> P[React SSR 页面与只读资源]
  P --> E[构建期 SSR 快照导出与公开资源归档]
  E --> V[纯静态产物校验]
  V --> W[GitHub Pages: 唯一生产托管]
```

- Content 编译层：读取白名单内容、校验结构和关联，生成不可变快照。任何需要生成的页面、搜索索引、RSS、Sitemap、llms.txt 都使用同一份发布清单，避免不同数据来源。
- Services：加载构建产物、按 ID/slug/lang 查询项目和文章、排序及聚合。启动时加载到内存，不为每个请求解析文件或实时访问 GitHub。数据不发生运行期写入。服务层不依赖 React 组件。
- Routes：URL 的唯一权威，读取参数、定位内容、处理 HTTP 状态和页面元信息，调用 `res.render()` 或已验证的响应接口。无第二套路由或 hash SPA。
- Frontend：呈现已确认 D3.3 页面，交互为组件内部状态（筛选、演示、主题、目录），不承担内容存储或权限判定。
- 发布：同一 Git commit、锁文件及内容快照应构建相同语义内容。构建期启动仅 loopback 的真实 VextJS 生产构建，根据同一公开路由清单请求正常 SSR 页面，校验并生成独立 HTML 和公开资源，停止服务后再执行纯静态测试。生产仅托管静态目录，不另开发静态渲染器或第二套页面。
- 所有公开内容可直接被浏览器/搜索引擎读取，断网时不依赖 GitHub API 完成页面首屏。不建立运行期自动同步任务；同步独立于访问请求。

## 4. 仓库和目录结构

已确认复用 `devcodex-labs/devcodex-labs.github.io` 为官网源码仓库。T00/R01 核查根站 `index.html` 与基于 main 的历史 Pages 发布记录、独立项目文档路径。真实当前 Pages 设置需 T01 再只读核对，不能从历史发布记录推断当前设置。T01 只在 develop 实施并本地提交，保留原有根 `index.html`，不改 main、不写远端或发布设置；CI 仅用于检查，实际生成目录不入 Git。

下列为建议逻辑结构，具体 `src/frontend`、config、routes 的文件约定必须跟随已锁定的 VextJS 2.1.0，不自造不存在的 VextJS API 或目录契约。

```text
devcodex-labs.github.io/
├── content/                       # 唯一人工维护的公开内容
│   ├── site.json                  # 品牌、导航、语言、站点地址
│   ├── founder.json               # 获准公开的身份、能力、经历
│   ├── taxonomies.json            # 分类、标签显示名及顺序
│   ├── projects/
│   │   ├── vextjs/
│   │   │   ├── project.json       # 项目元数据，稳定 ID
│   │   │   ├── en.md
│   │   │   └── zh-CN.md
│   │   └── ...
│   ├── posts/
│   │   └── why-vextjs-unified-routing/
│   │       ├── en.md              # 真实发布时才放入公开目录
│   │       └── zh-CN.md
│   ├── relations.json            # 真实依赖或概念性场景关系
│   ├── redirects.json            # 旧 URL → 新 URL
│   └── snapshots/
│       └── github-public.json    # 审核后的可重现元信息快照
├── assets/                        # 人工维护的公开资源（构建时复制/处理）
│   ├── brand/
│   ├── founder/
│   ├── fonts/
│   ├── projects/
│   └── posts/
├── src/
│   ├── config/                    # VextJS 环境、SEO、服务配置
│   ├── routes/                    # 公共 URL / 状态 / 页面渲染
│   ├── services/                  # content / projects / posts / site
│   ├── frontend/
│   │   ├── pages/                 # Home / Projects / ProjectDetail / ...
│   │   ├── components/            # Header / Footer / ProjectCard / ...
│   │   ├── layouts/               # SiteLayout / ArticleLayout
│   │   ├── features/              # search / demo / theme / reading
│   │   └── styles/                # tokens / base / components / pages
│   ├── types/                     # framework-owned 与共享业务类型隔离
│   └── locales/                   # 公共 UI 翻译（文章不在 UI 字典内）
├── scripts/
│   ├── validate-content.mjs
│   ├── compile-content.mjs
│   ├── sync-github.mjs
│   ├── verify-release.mjs
│   └── export-static.mjs          # 正常 SSR 快照导出、公开资源打包
├── tests/                         # unit / integration / e2e
├── .github/workflows/             # T01 仅 check；sync / release 后续授权实施
├── docs/                          # 需求、技术方案、维护和恢复手册
├── package.json
├── package-lock.json
└── README.md
```

`dist`、`out`、临时预览、搜索索引和发布包属于生成物，不作为人工编辑来源；仅发布独立校验后的公开 `out`。非公开草稿保存在仓库之外或私有工作区，不提交到公开 Git 历史。字体授权和媒体归属随资源保存。避免把全部原型、测试截图和历史审查大型产物长期累积到正式仓库。

## 5. 路由、国际化和 URL 契约

建议英文无前缀，中文 `/zh/`；内部标准语言 ID 为 `en`、`zh-CN`。两种语言有独立 URL，默认根入口始终英文，不因浏览器偏好强制跳转，用户主动切换。下面用英文路径表达，中文在相应路径加 `/zh` 前缀（技术索引等全站资源不重复）。

| 路径 | 功能 |
| --- | --- |
| `/`、`/zh/` | 首页 |
| `/projects/` | 项目列表，搜索与多维筛选 |
| `/projects/:slug/` | 每个项目稳定独立详情 |
| `/ecosystem/` | 技术方向与关系 |
| `/blog/` | 博客列表 |
| `/blog/:slug/` | 文章详情；公开时才存在 |
| `/blog/category/:id/` | 分类归档 |
| `/blog/tag/:id/` | 标签归档 |
| `/blog/series/:id/` | 系列专题 |
| `/about/` | 组织与创始人页面；支持 `#founder` 等章节 |
| `/docs/` | 统一文档入口（与 VextJS 默认 OpenAPI Docs 路径冲突需预检；本站关闭不需要的内置 API 文档或明确改路径） |
| `/rss.xml`、`/zh/rss.xml` | 各语言 RSS |
| `/sitemap.xml`、`/robots.txt`、`/llms.txt` | 发现索引 |
| `/site-data/projects.json` | 机器可读项目目录 |
| `/site-data/search-en.json`、`/site-data/search-zh.json` | 按语言公开搜索索引 |
| `/404.html` | Pages 错误页面；Node SSR 同时返回 HTTP 404 |

`q`、`category`、`status`、`license`、`page` 等筛选采用合法 query 参数；查询/分页应能分享链接、回退时恢复，不能进入无限制索引 URL。生产静态方式必须由客户端对同一公开索引计算筛选，避免请求不存在的服务端 API；基础列表 SSR 已可读。页内目录使用确定且唯一的标题 ID，能复制深链，切换语言只跳对应实际存在的页面或章节。无译文时保留原文并明确语言，不伪造翻译。

不复用现有 `/vextjs/`、`/monSQLize/`、`/devcodex/`、`/schema-dsl/`、`/flowkit/` 等项目文档路径；预检从公开仓库文档地址建立完整保留路径清单。统一规定项目 URL 使用 `/projects/<slug>/`；未知 slug 返回 404，不悄悄返回首页。静态导出需验证末尾斜杠、直接刷新、深层目录、真实链接及旧地址映射；正式页面导航用标准 `<a>` 链接，不依赖 Vext 专有 page-envelope 服务协议。canonical、hreflang、RSS、Sitemap 与最终托管目录 URL 保持一致（优先带尾斜杠的目录地址）；VextJS 2.1.0 默认规范化会去尾斜杠，应使用其公开支持的 head/SEO 接口验证最终输出，无法满足时作为正式发布前问题处理，不修改框架或假称已一致。不能通过全站 404 SPA fallback 冒充正确路由。路径变更仅在明确需要时维护 redirect 映射。

## 6. 内容契约与校验

### 6.1 项目资料：project.json

下面是结构示例，不代表已核实的 npm 版本或实际发布时间。版本由同步快照与已确认发布证据补充，不从 `package.json` main 自动推断。

```json
{
  "id": "vextjs",
  "slug": "vextjs",
  "name": "VextJS",
  "category": "application-infrastructure",
  "visibility": "public",
  "maturity": "released",
  "license": {"kind": "open-source", "spdx": "Apache-2.0"},
  "distribution": "public-package",
  "repository": "devcodex-labs/vextjs",
  "links": {
    "repository": "https://github.com/devcodex-labs/vextjs",
    "docs": "https://devcodex-labs.github.io/vextjs/"
  },
  "package": {"registry": "npm", "name": "vextjs"},
  "featured": true,
  "order": 10,
  "tags": ["nodejs", "typescript", "framework"],
  "locales": ["en", "zh-CN"],
  "sources": ["https://github.com/devcodex-labs/vextjs/blob/main/README.md"]
}
```

- `id` 一经公开稳定；`slug` 唯一、可读；路径仅允许规范小写 ASCII slug；原始 GitHub 仓库名保留实际大小写（如 monSQLize、cacheHub）。
- `category`、`tags` 引用公共分类字典；成熟度建议 `released | preview | in-development | planned | experimental | archived`；是否生产推荐另按事实说明，不把任何 release 自动标记为稳定生产级。
- `visibility` 代表网站公开展示资格，而不是仅根据 GitHub public 推断；`license.kind` 与 `maturity` 独立，`distribution` 区分公共包、源码、内部部署、未提供实现等；SPDX 未确认时为空并显示待核验，不伪造授权。
- `project.json` 可增加 `summary` 双语字段，详情正文由 en.md / zh-CN.md 管理，统一章节包括定位、问题、设计、能力、使用边界、贡献和证据链接；项目事实与版本状态以结构化元数据为准，避免正文重复冲突。
- 项目关系单独存储，每条关系指定 `kind: dependency | integration | conceptual`、证据与说明。只有依赖证据充分时标为真实依赖。FlowKit 专有授权及内部部署、Knowkit 仅规划、Codex Bridge 实际发布状态、monSQLize 支持边界必须通过官方资料核验后写入。
- 项目详情引用 `sources`、维护者确认事实或固定版本链接；未知数据不填 `0` 或虚构的最近更新时间。

### 6.2 博客 Front Matter

```yaml
---
id: why-vextjs-unified-routing
slug: why-vextjs-unified-routing
lang: zh-CN
title: 为什么 VextJS 选择统一路由？
summary: 从路由与请求生命周期出发，说明 API 和 SSR 共用服务的设计动机。
status: draft
publishedAt: null
updatedAt: null
author: rocky
category: architecture
tags: [vextjs, nodejs]
series: vextjs-design
seriesOrder: 1
projects: [vextjs]
translationOf: null
featured: false
seo:
  title: 为什么 VextJS 选择统一路由？
  description: 统一路由的设计动机与适用边界。
---

文章正文……
```

此示例为草稿结构，只能放在私有草稿区域；正式公开文件必须 `status: published` 并具有真实日期。不能将草稿放到公开仓库然后仅在页面隐藏。

- `id` 在翻译组中稳定；每个实际文章语言版本唯一键 `(id, lang)`；`slug` 在相应语言下唯一，默认翻译使用相同 slug，必要时映射不同 slug；`translationOf` 可记录原始 `(id, lang)`，不允许悬空、循环或虚构关联。
- `publishedAt`、`updatedAt` 使用明确 ISO 日期或时间（全站固定约定）；更新时间不能早于发布时间；正式公开日期由作者确认，构建不擅自更新。草稿不得进入公开内容 manifest。
- 标签、分类、系列、作者和项目引用必须存在；系列排序唯一且有确定的并列规则。
- 阅读时长由中英文字符/单词数计算并标记为估算；H2/H3 构建目录，ID 稳定且重复标题可区分；文章摘要用于列表和分享；不强制生成未经审核的英文正文。
- 图片等资源只从获准公开目录加载；对 Markdown 内相对链接、图片文件、代码语言、Mermaid 图和数学公式进行构建校验。禁止任意 HTML/脚本、嵌入 iframe、事件属性和危险 URI。
- 发布、更新、撤下均需生成新的公开 manifest、RSS、Sitemap、搜索索引及相关页面；不能留下旧构建中的孤立文章产物。Git 历史中已经公开的内容无法靠下线保证彻底删除。

### 6.3 个人资料与站点配置

`founder.json` 建议字段：`id`、公开显示名 Rocky、GitHub `rockyshi1993`、本地头像路径、经批准的社交链接、双语简介、经历和技能条目、项目 ID、证据链接。真实头像优先从已确认公开地址 `https://avatars.githubusercontent.com/u/175696301?v=4` 获取后本地化、记录来源并校验资源；无法取得时保留有文字说明的合理回退，不能使用他人头像或冒充真实下载成功。

职业展示依需求 V1.1：10 年以上研发经验、近 5 年创业经历、曾担任技术负责人、Node.js/TypeScript 后端与应用架构、复杂商业系统、AI Agent 与 AI Native 工程化。发布前由本人核准完整文案；不擅自公开雇主内部指标、私人资料、联系方式或未经确认的履历日期。

`site.json` 保存站点名称、简介、默认语言、已确认公开 origin、导航、链接、精选排序、品牌资源和 SEO 默认值。生产构建缺少有效 origin 时失败，而不是把测试地址写入 canonical/RSS。允许相同代码部署到不同受控 origin，但只确定一个正式 SEO canonical；预览环境禁止索引。

## 7. 内容处理、博客与搜索

### 7.1 编译流水线

1. 扫描批准的 content 与 assets 白名单，拒绝路径穿越、重复 ID、大小写冲突、损坏链接及不允许的草稿。
2. schema-dsl 校验 JSON/Front Matter；跨记录检查分类、关联、译文、关系图、slug 与保留路径。
3. 解析 Markdown AST，禁用原始 HTML，启用 GFM，按白名单生成安全 HTML；处理标题锚点、代码、表格、链接和媒体；代码高亮、公式、技术图使用受控渲染流程，输出再经过适当的清理及验证。
4. 构建公开内容清单（按语言、ID、slug、日期、分类索引）；生成文章 HTML、目录、阅读时间、搜索索引、SEO 元信息、RSS、Sitemap 和机器可读目录。
5. 检查资源存在、页面依赖、内容快照状态、外部链接（外部临时失败记录区别于内部坏链）；输出构建报告、公开路由 manifest、Git SHA/依赖版本。原子产出新目录，不在旧产物上增量残留。
6. VextJS 启动从不可变快照读取；本地开发可监听白名单内容并重建索引，生产不需要文件监听或持续写磁盘。

### 7.2 搜索和列表交互

按当前语言搜索 title、summary、正文纯文本、tags/category；英文大小写归一和 Unicode NFKC，中文采用适合短语/连续汉字的归一匹配；不要仅用英文空格分词。排序优先标题、标签、摘要及正文，再以时间或显式精选规则稳定打破并列。首版小规模内容不采用向量检索或服务端搜索集群。索引必须仅包含公开文章和已收录项目，按语言拆分、按需加载，并做无 JavaScript 时可阅读的基础列表与归档。

列表需支持分页、分类、标签、系列、搜索结果、清除筛选、空状态和返回保留。开发/构建 SSR 与生产静态页面使用同一筛选语义；有 query 的页面不得被误当成独立可索引文章。精选仅显示在默认未筛选场景，不在筛选结果重复出现。文章上一篇/下一篇与相关文章基于真实系列、分类和项目关系，不调用模型临时推荐。

### 7.3 GitHub 元信息同步

自动化只处理公开、已批准收录的项目：名称、仓库是否归档、公开 Release、许可证元信息、Stars、最近更新时间、快照来源与抓取时间。仓库 `pushed_at` 不等同于项目最后发布时间；draft/prerelease 不视为正式 release；npm dist-tag 与 GitHub Release 单独记录，缺少证据不填版本。人工维护的成熟度、授权、重点介绍、项目排序、公开范围不被自动覆盖。

建议每日或手动触发独立同步 workflow；使用受限只读凭据，分页、限流、超时、有限重试、ETag/条件请求；只对真实有变化且通过校验的快照生成候选更新，发现新公开仓库进入待审核清单，不直接发布。API 故障时保留最后有效快照并标注数据时间，不把缺失字段置零或阻断访客。任何同步不会绕过正式发布授权。首版不在浏览器访问 GitHub Token，不保存私有仓库信息，不执行远端 README 内容。

## 8. UI 实现与渐变 Hover 补充

### 8.1 设计基线

D3.3 保留首页首屏、VextJS 请求演示、非对称代表项目布局、技术生态、博客编辑式排版及创始人页。抽取统一 tokens（颜色、字号、行高、间距、圆角、阴影、动画速度）；将组件的正常、hover、focus-visible、active、disabled 等状态集中实现。遵循基线的深蓝黑与青绿强调色，不重新设计整站。UI 使用 Noto Sans SC 体系，代码使用 JetBrains Mono 体系；正式取得合法字体并记录授权，本地化、子集化及字体回退，首屏优先必要字符，避免巨大 CJK 字体阻塞渲染。具体字体文件未在原型验证真实加载，须做联网部署验证。

### 8.2 新增设计验收 D-01：渐变区域光影反馈

D3.3 当前代码中 `.stage`、`.show-visual.vext/bridge/data`、`.featureartvisual` 等包含渐变视觉，`.showcard:hover` 已有整体提升反馈。正式组件统一建立 `GradientSurface` 的视觉规则（可用 CSS utility/共享样式，不强制另建复杂 React 抽象）。

| 区域 | 默认与交互状态 |
| --- | --- |
| 首屏 VextJS 演示 | 保持固定位置，边框和渐变光晕柔和变化；内部控制独立；不把整个演示容器误设为链接 |
| 代表项目渐变图 | 随 hover/focus-within 增亮，边框加强，可点击外层最多上移 2px，箭头平移约 3–4px |
| 精选博客视觉 | 只有外层可点击区域变化，渐变光影同步，不出现嵌套背景色块 |
| 其他含渐变的展示 | 按同一规则评估；无交互的装饰图只允许微弱光影，不增加错误点击暗示 |

实现：`position: relative`、隔离叠层，使用 `pointer-events:none` 的伪元素叠加低强度径向光晕，transition 180–250ms，使用 transform/opacity 与颜色变化，不动画改变 padding/width/height。鼠标跟随仅作为可选细节，对 `hover:hover` 且 `pointer:fine` 生效；以 CSS 变量记录位置，合并到每帧一次更新，离开时恢复。不要全局监听鼠标、产生常驻无限循环或让光晕遮盖文本、代码及焦点环。触屏不依赖 hover；focus-visible 有等价的静态反馈；减少动效模式不跟随、不移动，但保留清晰边框和手动操作。检查两种主题下文本对比度及点击区域。

### 8.3 动态演示与可访问性

保留 VextJS SSR/JSON 选择、请求节点高亮、模拟响应；Codex Bridge 和 FlowKit 概念演示按明确流程运行，人工确认节点必须停住，用户手动确认才能前进。演示只模拟设计行为，不调用真实远程执行服务，不伪造耗时。离开可视区域/切换页面时暂停并清理计时器，提供暂停、重播、逐步推进，减少动效模式仍支持手动。博客阅读进度和目录定位、代码复制、菜单键盘操作、tab 切换与焦点恢复遵循 D3.3 已确认交互。

使用语义 HTML、真实链接和按钮、正确 heading 层级、skip link、键盘可访问、focus-visible、清晰可点击区域、图片替代文本；颜色不是唯一状态标识。以 WCAG 2.2 AA 作为目标，自动检测结合人工键盘、缩放、对比度与读屏检查，不从截图推断全面合规。

## 9. SEO、开放内容、性能与安全

- 首页、项目、文章等各有真实 HTML、唯一标题和摘要、canonical、Open Graph、实际存在的双语 hreflang 和适当结构化数据（Organization/Person/BlogPosting，按事实使用）。禁止把演示文章、非公开项目或假数据作为结构化信息发布。
- RSS、Sitemap、llms.txt、机器可读项目目录均从公开 manifest 生成；Markdown 原文如提供公开入口，仅导出已发布文章及项目正文，不导出私有草稿或管理字段。所有外链真实可达或注明外部状态。
- 不使用 hash URL 作为正式文章地址；静态输出生成每个页面实体 HTML。错误页使用合适 HTTP 状态；部署平台限制无法设置重定向状态时明确说明并验证兼容方案。
- 构建时优化图片、声明尺寸、懒加载非首屏图；字体本地化，按字符集合理拆分；不需要复杂交互的页面可在 VextJS 真实支持后使用 `hydration:none`，但不能损失必要的主题、目录、复制或搜索功能。仅在真实验证框架支持局部策略时使用，不自行宣称 Islands/partial hydration。
- 内容服务为公开只读，不启用数据库、Session、CSRF 业务流或 Redis。保留安全响应头、严格内容校验；如确实存在第三方链接，`target=_blank` 使用安全 rel。生产 CSP 按实际脚本与样式验证，静态宿主不能配置自定义响应头时记录限制，HTML meta CSP 只能承担其支持的部分。预览环境隔离；日志不记录个人敏感数据。
- 建议性能目标：生产移动端 Lighthouse LCP ≤2.5s、CLS ≤0.1（定义设备/网络、重复测试并记录中位数；真实用户 INP 等需上线后有足够数据才能判断）；初始 JS/CSS、字体和图片体积在 T01/T03 建立实测基线后设预算。不要用未经测量的“毫秒级”“零开销”宣称。浏览器可用性不依赖第三方头像/字体/CDN或 GitHub API。

## 10. 冻结部署方案与发布门禁

### 10.1 唯一生产路线

**VextJS 2.1.0 + TypeScript + Native + React SSR，在构建阶段执行正常路由 handler，快照导出纯静态目录，GitHub Pages 托管。** 采用现有组织站点 https://devcodex-labs.github.io/ ，不另设常驻 Node.js 服务器、数据库或 Sites。T00-R02 原生预渲染不符合本网站双语 SEO 验收，因此不再作为生产生成机制；`static/revalidate` freshness 与 `hydration:none` 不是静态站点导出。不因本网站改造 VextJS 或另建通用 SSG。框架能力改进可作为 VextJS 独立需求，未经授权不实施。

### 10.2 SSR 快照导出实施契约

1. 使用唯一公开内容 manifest 枚举所有已确认的英文/中文页面、项目、文章、分类、标签、专题和必须存在的归档、404 等有限路由；不硬编码逐篇 URL，不依赖无限 query 空间。不发布未获批准的草稿、测试 fixture 或空壳。
2. 先完成内容校验与不可变快照，使用锁定的 VextJS 版本进行真实生产构建。仅在构建机器以临时 loopback 进程启动 VextJS；明确端口、超时、健康检查、启动/关闭和异常清理，不能依赖已运行的个人服务或正式服务。
3. 对每条公开路由以明确 locale/URL/HTML Accept 发起请求；校验状态、Content-Type、非空实际正文、lang、title、description、canonical、hreflang、嵌入 hydration 数据及实际资源。每个 `/path/` 写入真实独立 `path/index.html`，将经验证的 404 响应保存为 `404.html`。目录路由及 SEO 尾斜杠使用一致规范，不能把 301 当作完全一致的证明；生成 RSS、Sitemap、robots、llms.txt 及搜索数据时共用同一公开 manifest。
4. 仅复制由 Vext 公开资源清单和已批准公开内容确定的 JS/CSS/字体/图片/SVG/JSON 等必要资源，拒绝路径穿越、大小写/目标文件冲突、符号链接越界与任何保留项目站前缀。输出干净 `out/` 与 `.nojekyll`。不整体复制 `dist/client`，不导出 server/renderer.cjs、内部 manifest、配置、凭据、source map、私密内容或未发布草稿。不在旧产物上累积增量残留。
5. 停止本次 Vext SSR 进程，再由独立静态 HTTP 服务复证全部直达页面、深链刷新、真实 404、普通链接、双语、主题、搜索/筛选、文章目录、动画和渐变 Hover；不得有生产运行时 API 或 Vext 增强导航协议依赖。不引入伪 API、SPA fallback、第二渲染器或对框架源码打补丁。
6. T01 只建设可复现工程和最小 smoke 导出/产物门禁；T02 实现实际内容编译与完整 route manifest；T03/T04 扩展正式全部页面/内容与 SEO；T05/T06 验收完整候选。发生问题时在已确认架构内最小修复并复证，若存在真实架构阻塞，报告并请用户决策，不自行切换生产路线。

### 10.3 仓库、路径保护、发布与回滚

- T01 先只读核对真实 origin、现有分支、worktree、main/develop SHA、部署历史、当前可读取的 Pages 源设置与 workflow；保存旧主页和发布基线，不丢弃已有改动。开发只在 develop；提交标明 `DEV-CODEX-SITE-V1/T01`。本阶段本地提交，无远端推送、main 合并、Pages 设置修改或发布授权。后续每次推进遵循用户确认的范围。
- 现有根首页 `index.html` 在 T01 保持原样，生成目录不入 Git，T01 CI 只做 install/build/typecheck/test/候选产物校验，不包含部署步骤或 Pages 写权限。不假设 main 推送安全：既往 Pages 发布与 main 有关联，正式合并/推送前必须核实或获准配置发布隔离，另行确认公开发布。
- 组织站只负责 `/`、`/zh/`、`/projects/…`、`/blog/…`、`/ecosystem/`、`/about/`、`/docs/`、批准的根级资源等路径。各项目继续独立发布文档。构建前根据公开仓库 Pages 状态及真实路径建立可复查的保留前缀清单（初始包括 vextjs、monSQLize、schema-dsl、devcodex、flex-rate-limit、permission-core、commflow、lorebit、capability-graph、intent-runtime、flowkit 等；即使某已启用 Pages 的入口当前 404 也保留）；对大小写折叠、路径重名、资产与根级文件冲突 fail closed。无需复制各项目文档，不能覆盖项目仓库已有发布流程；/projects/<slug>/ 与 /<project>/ 文档入口明确区分。保留原根页四个入口的真实跳转或等价导航。
- 根 `robots.txt` 作用于整个域名，不屏蔽各项目文档；官网 sitemap/404/资源路径不得改变独立项目站的可用性。发布前建立基线探测并记录 HTTP 状态、标题/canonical/关键资源，发布后重新检查全部已有文档入口、官网各路由与错误页；外部当前 404 不伪报正常。真实平台分发、缓存、索引及路径冲突后优先级尚未验证，留 T06/T07 门禁，不为验证而制造线上冲突。
- 正式发布采用独立人工确认门禁（例如经确认的 `workflow_dispatch` 固定 commit/产物，以及实际支持的受保护环境）；T01 不配置执行部署的 workflow、不更改远端设置。内容同步不得绕过发布授权。发布前固定经过复审的 SHA、lock、内容快照、构建产物哈希和回滚基线；只发布批准的公开 `out`。保留前一成功产物及对应 commit/配置，在隔离环境验证恢复；必要时按已批准流程回滚，验证官网和各独立文档入口。

**外部托管门禁保留：** 本地验证不等于线上验收。T06 准备、审批与回滚演练，T07 获得明确授权后才执行部署及真实匿名访问复证；不得为 T01 提前发布。

## 11. 实施阶段与交付门禁

以下阶段是工程任务安排。T00 系列已完成且唯一技术选型已冻结；当前只获准进入 T01，完成自审、验证、提交并汇报后停止。关键阶段与发布需确认。

| 阶段 | 需求对应 | 交付物 | 通过标准/门禁 |
| --- | --- | --- | --- |
| T00 技术预检（已完成） | R11/R12 | T00、T00-R01、T00-R02 报告及证据 | VextJS 2.1.0 正式版、SSR 快照本地验证通过；原生预渲染专项未过；用户确认 SSR 快照 + GitHub Pages |
| T01 工程基线（已授权） | R07/R09/R11 | 官方 scaffold、目录、环境、最小 SSR/导出 smoke、脚本、测试、只检查的 CI、统一设计 tokens 与 Hover 基础 | 无数据库服务、可从干净 checkout 构建；固定 develop 提交与自审证据，保留 main/旧主页、无远端写入或发布 |
| T02 内容引擎 | R03/R05/R06/R07/R08 | 内容契约、校验、Markdown 编译、公开 manifest、索引、同步候选 | 正反例、草稿泄漏测试、重复 slug/译文/引用错误阻断；无网络亦可访问 |
| T03 页面及交互 | R01–R05/R09 | 七类核心页面、归档、搜索、目录、动效与 Hover | 视觉对照 D3.3、双语、双主题、响应式、键盘交互、直达 URL；不改变确认过的风格 |
| T04 真实内容与发现 | R02/R03/R04/R05/R08/R10 | 全部适合公开的项目资料、获准头像和字体、首发真实博客、SEO/RSS/AI 索引 | 审核项目状态、授权、版本、个人贡献、事实来源；至少三篇首发文章为建议目标，实际经本人确认 |
| T05 独立复审 | 全部 P0 | 固定 SHA 验收报告、测试记录、视觉对照、问题整改 | 通过内容/安全/性能/无障碍/功能/构建/部署回滚检查；未验证明确标记；可用另一执行会话独立核查 |
| T06 发布准备与确认 | R11/R12 | 发布清单、不可变产物、回滚方案、预览与候选 URL | 公开内容、部署目标、域名、旧文档、访问权限经维护者确认；无授权不实际发布 |
| T07 正式上线 | 已授权时执行 | 实际部署、外部匿名访问证据、发布记录 | 可从公开网络进入首页和深链、旧站与项目文档未受影响；必要时按批准策略回滚 |

T00 的隔离预检证据保持只读；不将试验工程、调试依赖、个人凭据和大型日志提交正式仓库。T01 及后续若遇实际阻塞，保留失败证据并最小化解决，不直接修改 VextJS、站点生产分支或托管设置。每项需求用 `DEV-CODEX-SITE-V1/Txx` 跟踪；记录实际验证与未验证，不虚构测试通过。

## 12. 验收矩阵与证据要求

| 验收域 | 主要断言 | 证据 |
| --- | --- | --- |
| 自研框架 | 安装锁定的 VextJS、原生路由/service、真实 SSR；静态产物由真实 Vext SSR 快照生成 | npm 版本/lock、构建日志、运行请求与产物 HTML |
| 内容 | 全目录真实收录/排除清单；12 个原型代表项目及其余获准项目逐项核验；草稿不泄漏、引用无悬空 | 内容校验报告、来源、公开清单与负例 |
| 博客 | 文件创建、预览、发布、更新、下线和恢复；搜索正文、分类、标签、系列、RSS；图/代码/目录 | 私有测试内容的发布模拟、两次构建差异、回滚测试 |
| 导航 | 直接 URL、刷新、404、语言切换、键盘焦点、返回筛选保留、章节深链 | HTTP 状态、Playwright 端到端、手动检查 |
| 设计 | D3.3 视觉对照；统一字号和间距；渐变 Hover 无内层冲突/抖动，鼠标、触屏、键盘兼容 | 实际截图/录像、交互断言，不用旧原型结果冒充正式结果 |
| 响应式 | 7 类核心页面至少覆盖 320/390/768/1024/1280/1440 等 6 种宽度、双语双主题；新增归档及所有实际项目/文章模板补充代表性测试 | 真实浏览器运行记录；视觉截图结合人工审查，不仅检查横向溢出 |
| 动效 | 暂停、恢复、离屏停止、重播、人工门禁、减少动效及卸载清理 | 普通/减少动效模式的交互测试 |
| 字体/资源 | GitHub 真实头像、本地字体/授权、资源路径、两主题对比；网络失败回退 | 网络请求、computed font/字体加载、文件核验和实际渲染 |
| 安全 | Markdown XSS、路径穿越、危险 URI、公开凭据、草稿/私密资源检测；无写接口 | 恶意内容负例、产物扫描、HTTP 测试 |
| SEO | 无 JS 仍有可读 HTML，canonical/hreflang/分享/RSS/Sitemap/llms.txt 一致，预览禁止索引 | HTML 检查、索引一致性校验、公开匿名访问 |
| 兼容性 | Chromium、Firefox、WebKit 代表场景，键盘/辅助技术；实际构建 Node 版本及 GitHub Pages 选定环境 | 浏览器报告、部署响应与日志；不夸大跨浏览器覆盖 |
| 发布与恢复 | 固定 commit、干净重建、无新增外部服务、上一版本可恢复；既有项目站链接不受影响 | 发布 manifest、基线与候选对比、恢复演练 |

正式上线 P0 不存在阻断缺陷，全部需求有可复核结果；允许暂缓非必要 P1，但必须列出影响和理由。对不能在当前环境核验的外部头像、字体、Pages、域名或辅助技术等，不标为通过。

## 13. 冻结决策与本轮授权边界

1. 已确认 VextJS 2.1.0 正式 npm 版本、TypeScript/React、Native、无数据库、SSR 快照导出、GitHub Pages 及 Git + Markdown/JSON 文件内容；不保留原生预渲染或 Sites 的并行生产方案。
2. 已确认复用 `devcodex-labs.github.io` 仓库和现有组织官网地址，保留独立项目文档。T01 核对实际 Pages 设置的可见性，采取本地 develop 提交、保留旧主页与仅检查 CI 的隔离策略；后续 main、远端推送可能触发发布时另行确认。
3. 已确认 D3.3 为视觉基线及 D-01 渐变 Hover 补充。T01 只建立设计 tokens、共享交互规范和 smoke，不将原型旧 CSS 或模拟内容当成正式页面，也不宣称全站还原已经完成。真实头像、字体许可及公开个人履历、首发文章审核仍属后续交付。
4. T01 授权范围：仓库预检、工程基线实施、自审、实际验证、develop 本地提交与汇报。未授权合并 main、推送、发布或修改 Pages 设置，未授权 T02/T03 等后续阶段。当前文档是技术决策冻结，不代表 T01 已完成；工程验收以实际 commit 和证据为准。
5. 真实外部部署、完整内容、性能、跨浏览器、无障碍、路径保护及回滚均需在对应阶段验收。T00/R01/R02 原始证据不重跑、不修改；原生构建期语言及逐参数 SEO 问题如需修复，另立 VextJS 需求。

## 附录：核查来源与基线

- 需求文件：`devcodex-labs-site-requirements-v1.1.md`，SHA-256 `297992f513b1ea9dab6d9d3d956e40b93cb2f023207cfced5acdb5c345730a78`。
- D3.3 原型：`devcodex-design-d33.html`，SHA-256 `4cdcc552e4846d277baa61afc899bc6a5e88374402ecf8e7fda6f9f20b362889`。已检查渐变和 hover 相关 CSS；旧原型测试记录仅为历史视觉基线，不是正式应用证据。
- VextJS README（读取 main，Git blob SHA `a73500902b759dd84e11e82bc734d90d301c55da`）：https://github.com/devcodex-labs/vextjs/blob/main/README.md
- VextJS package.json（Git blob SHA `3325a9b38f6af878ecba9600b04f8117f0bb6f03`）：https://github.com/devcodex-labs/vextjs/blob/main/package.json
- 现有组织官网 index.html（Git blob SHA `92a6a823f86072291d202e653adcb79ad694829e`）：https://github.com/devcodex-labs/devcodex-labs.github.io/blob/main/index.html
- GitHub Pages 官方说明：https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- ChatGPT Sites 官方说明：https://learn.chatgpt.com/docs/sites （支持的 site shape、保存/部署版本、公开访问及限制；未证明 VextJS 兼容）。
- npm 正式版本：T00 实际查询官方 registry，`vextjs@2.1.0`，https://www.npmjs.com/package/vextjs
- T00 隔离验证：`D:/CodexBridge/temp-artifacts/thread-025a0f340bab3e934fece666/t00/T00.md`；原 Thread `01a23fe3-1bcd-76a3-8831-064ae296f6d7`，Turn `01a23fe3-873f-7d13-8cdd-9596551b584d`。
- T00-R01 独立复审：`D:/CodexBridge/temp-artifacts/thread-868a16e62f9bf94d559db65b/review/T00-R01.md`；原 Thread `01a23ffd-dfc2-7b00-b8a0-dabd0361c414`，Turn `01a23ffe-4cd1-7093-98ed-584db6906a46`。
- T00-R02 专项补证：`D:/CodexBridge/temp-artifacts/thread-0e1b0d31eeaa8c44634b5fb2/r02/R02.md`；原 Thread `01a24021-83db-76e1-af36-d11b70a8d696`，Turn `01a24022-24ea-7663-89af-a1822b4b2df1`。本修订依据已核实的会话最终消息及原生命令记录，不声称已在 ChatGPT 容器直接读取本机 R02 完整报告。
- 本版基于 V1.0 源文件（SHA-256 `520bef8706831ac568d492dc6c68c7001aaa75c2549b48abff208e6592acd3fa`）定向修订。完整原型与历史产物保持原状；不把本机报告路径作为 ChatGPT 下载地址。
