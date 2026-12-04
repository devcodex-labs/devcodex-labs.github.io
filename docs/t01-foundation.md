# DEV-CODEX-SITE-V1/T01 工程基础与接续契约

## 决策与来源

唯一生产生成路线为 npm 正式版 VextJS 2.1.0、TypeScript、Native、React SSR、构建期站点专用 SSR 快照和 GitHub Pages。依赖使用 npm 官方 registry 和 lockfile，Node 24.22.2 与 npm 11.19.1 在本机和 CI 钉住同版本。项目沿用 T00 已验证的 `vext create --template fullstack-react --frontend react --adapter native` 生成约定，保留主体配置、TypeScript 和文档模板。生产构建由正常 Vext route handler 渲染。T01 使用 Node 内建测试。后续内容校验与 Markdown 依赖在 T02 核定。

| 已确认基线 | SHA-256 |
| --- | --- |
| 需求 V1.1（宿主原件） | `297992f513b1ea9dab6d9d3d956e40b93cb2f023207cfced5acdb5c345730a78` |
| 技术方案 V1.0（宿主原件） | `520bef8706831ac568d492dc6c68c7001aaa75c2549b48abff208e6592acd3fa` |
| D3.3 `devcodex-design-d33.html`（宿主原件） | `4cdcc552e4846d277baa61afc899bc6a5e88374402ecf8e7fda6f9f20b362889` |
| [技术方案 V1.1](devcodex-labs-site-technical-design-v1.1.md)（从宿主发来的会话输入原样同步，44,766 UTF-8 字节） | `664edca38b0aec2c6cdf79d5eb919abedc0f054ba06e075315b5148ad3d9f26c` |

- T00 的真实生产 SSR、三份内容页、一份 404 和静态浏览器交互样本通过。原报告统计 47 条检查，含重复及清理记录。原件 `D:/CodexBridge/temp-artifacts/thread-025a0f340bab3e934fece666/t00/T00.md`，文件 SHA-256 `b04aea6a644f5b1f06495aabf7a694abb25ae692d91ffe67319e041176a0aaf1`。同目录 `evidence/`、`app/`、`published/package/` 可复查。
- R01 独立复算 42 份带哈希响应正文及四份快照，确认本地样本和普通导航。发现首轮 locale 错误，最终项目 canonical 仍为无斜杠版。原件 `D:/CodexBridge/temp-artifacts/thread-868a16e62f9bf94d559db65b/review/T00-R01.md`，SHA-256 `dc521ebf942e0d30bf950294c8d86bac5bcdd42b793fd6e2e277ad6415c2ab30`。
- R02 原生构建实测 10 个内容页及静态交互。五个中文页的文档 lang 和运行时 locale 错误，四个第二 slug 复用首 slug 元信息，九个非根 canonical 指向无斜杠 URL。因此原生预渲染未达到本站门禁。原件 `D:/CodexBridge/temp-artifacts/thread-0e1b0d31eeaa8c44634b5fb2/r02/R02.md`，SHA-256 `dc442af8601bcb43e5333cddefa37ec47374cebf1ab0b2f59260d89945b022952`。

历史报告与原件作为只读依据。需求 V1.1 和 D3.3 原型由宿主保管。

## T01 候选、后续内容与 URL

T01 的本地候选为 `/`、`/zh/` 和独立 `404.html`。回环 SSR 验证另有环境开关控制的 `/preview/:slug/`，显式排除在输出清单之外。默认根页英文，以普通文档链接切换语言。候选 HTML 有 noindex、nofollow。Vext 2.1.0 的结构化 SEO 会裁掉尾斜杠，当前使用公开 `res.render(..., { head: { links } })` 渲染显式 canonical/hreflang，自指和互指均对应静态目录地址。OpenAPI 关闭。部署前要在实际 Pages 验证 URL、跳转、SEO 和 404。

正式根站路径包括 `/projects/`、`/projects/:slug/`、`/blog/`、`/blog/:slug/`、`/blog/category/:id/`、`/blog/tag/:id/`、`/blog/series/:id/`、`/ecosystem/`、`/about/`、`/docs/` 及其 `/zh` 对应路径。T02 提供一份公开内容与路径 manifest，由 T03/T04 扩展 SSR 页面及导出，统一生成 RSS、sitemap、robots、llms.txt、site-data。内容按 [目录契约](../content/README.md) 接入，Vext 服务位于 `src/services/`，组件内交互位于 `src/frontend/features/`，消息按 Vext 约定置于 `src/frontend/locales/`。根 robots 必须保留独立项目站的抓取。

T01 CSS 对齐用户提供的 D3.3 最终色板、字体回退、尺寸、断点、焦点、skip link 和减少动效规则。D-01 渐变以边框和弱光晕反馈，顶层链接最多上移 2px，箭头 4px，首屏固定；触屏与减少动效保持静态反馈。T03 对原型进行真实页面视觉对照，T04 核验字体许可及头像来源。原项目首页四个入口及其后续等价导航应保留。

## Pages 隔离与项目路径

2026-12-04 从 GitHub API 读取 `build_type=legacy`、`status=built`、`source.branch=main`、`source.path=/`。部署 5616498117 与动态 workflow run 30233496893 均对应 `55ff380cfaf99ecfea022484914e1d8fa60d2f54` 并成功。公开根页返回 200，字节等同该 commit 的 `index.html`。仓库历史初始提交只有此页面。T01 的 `check.yml` 只有手动触发与只读代码权限，执行安装、构建、类型检查、测试和本地候选验证。T01 正式隔离为本地 develop 提交。

**向 main 推送前，重新读取 Pages source 并核实该推送与发布隔离。** 当前 `main:/` 会触发分支发布。需要更换源或配置手动发布门禁时，先获得单独授权，完成并验证隔离后再推进。T06 固定经复审的 commit、清单和产物哈希，复查项目文档、缓存和回滚基线；T07 经明确授权后才执行正式发布与线上验收。参见 [GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

`scripts/protected-pages.json` 冻结了 GitHub 组织公开 repo 的 Pages 状态与实际线上路径检查，占用路径按大小写折叠保留。flowkit 已启用 Pages，线上 404 仍保留。构建离线使用冻结清单。每次扩展 URL 清单或进入正式候选检查前，运行 `node scripts/check-project-pages.mjs` 重新发现新增项目与状态漂移，人工核对实际地址后更新冻结清单。新增已启用 Pages 的项目在重建前必须录入；已有保护项即使暂时失效仍保留。所有候选文件及父目录统一检查路径、大小写和冲突。
