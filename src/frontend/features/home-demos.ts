type Localized = readonly [en: string, zh: string]

interface Scenario {
  label: Localized
  input: string
  steps: readonly Localized[]
  result: string
  explanation: Localized
  confirm?: boolean
}

interface Demo {
  version: string
  topic: Localized
  scenarios: readonly [Scenario, ...Scenario[]]
}

export const demos = {
  vextjs: {
    version: '2.1.0',
    topic: ['Shared routing, distinct responses','统一路由，不同响应'],
    scenarios: [
      { label:['SSR','SSR'], input:'GET /\nAccept: text/html\n\nres.render("index", { greeting })',
        steps:[['Match route','匹配路由'],['Read greeting service','读取问候服务'],['Render HTML','渲染 HTML']],
        result:'200 · text/html\nHello, Vext!',
        explanation:['The pinned starter uses the same greeting service for its HTML and JSON routes.','固定版本脚手架的 HTML 与 JSON 路由调用同一个问候服务。'] },
      { label:['JSON','JSON'], input:'GET /api/hello\nAccept: application/json\n\nres.json(greeting)',
        steps:[['Match API route','匹配 API 路由'],['Read greeting service','读取问候服务'],['Send JSON','发送 JSON']],
        result:'200 · application/json\ndata.message: "Hello, Vext! Welcome to vext."',
        explanation:['The scaffold wraps the handler data in its JSON response envelope.','脚手架将处理器数据封装在 JSON 响应体中。'] },
      { label:['Unknown path','未知路由'], input:'GET /unregistered-example/\nAccept: text/html',
        steps:[['Match route','匹配路由'],['No route found','未匹配路由'],['Return 404','返回 404']],
        result:'404 · Not Found',
        explanation:['The unregistered route returns 404 in the local 2.1.0 scaffold fixture.','在本机 2.1.0 脚手架样例中，未注册的路由返回 404。'] },
    ],
  },
  'codex-bridge': {
    version:'1.0.0',
    topic:['Authorized handoff to local Codex','从远端请求到本机授权'],
    scenarios:[
      { label:['Authorized scope','授权范围内'], input:'Request: read-only check\nThread cwd: approved root\nHost approval: waiting',
        steps:[['Relay request','转发请求'],['Check exact local scope','检查本机精确范围'],['Simulate local approval','模拟本机批准'],['Match tool evidence','关联工具证据']],
        result:'Local tool result · exit 0\nMarker: BRIDGE-HELLO',
        explanation:['The simulated confirmation lets the example proceed. In a real session the native host controls approval and the sandbox.','模拟确认仅推进示例。实际批准与沙箱权限由本机宿主控制。'],
        confirm:true },
      { label:['Scope mismatch','范围不符'], input:'Request: read-only check\nThread cwd: outside the approved root',
        steps:[['Relay request','转发请求'],['Compare canonical cwd','检查规范工作目录'],['Stop before execution','执行前停止']],
        result:'Scope rejected\nNo local tool result',
        explanation:['A shared Connector does not expand the exact workspace scope allowed by the local Bridge configuration.','共享 Connector 不会扩大本机 Bridge 配置允许的精确工作目录范围。'] },
    ],
  },
  monsqlize: {
    version:'3.6.0',
    topic:['MongoDB query and lookup result','MongoDB 查询与匹配结果'],
    scenarios:[
      { label:['Match','查询命中'], input:'store.collection("reports").findOne({\n  slug: "weekly"\n})',
        steps:[['Select collection','选择集合'],['Apply query policy','检查查询策略'],['Read a matching document','读取匹配文档']],
        result:'{ "slug": "weekly", "status": "ready" }',
        explanation:['The fixture contains one matching MongoDB document. The card illustrates a cache policy; this example does not assert a cache hit.','样例中有一条匹配的 MongoDB 文档。卡片展示缓存策略，此例并未测量缓存命中。'] },
      { label:['No match','无匹配'], input:'store.collection("reports").findOne({\n  slug: "unlisted"\n})',
        steps:[['Select collection','选择集合'],['Apply query policy','检查查询策略'],['Return no document','返回空结果']],
        result:'null',
        explanation:['The fixture has no matching document. In an application the host supplies the MongoDB connection and controls shutdown.','样例中没有匹配文档。实际应用由宿主提供 MongoDB 连接并负责关闭。'] },
    ],
  },
  'capability-graph': {
    version:'2.2.0',
    topic:['Required edges and partial resolution','依赖边与部分解析'],
    scenarios:[
      { label:['Complete','完整解析'], input:'graph.resolve({ ids: ["reports::view"] })\n\nreports::view requires reports::schema',
        steps:[['Select capability','选定能力'],['Follow requires edge','沿依赖边解析'],['Resolve both nodes','解析两个节点']],
        result:'complete\nreports::view → reports::schema',
        explanation:['Both capabilities exist in the pinned local Provider fixture. The result describes the graph. The host decides execution order and permissions.','固定本地 Provider 样例包含两个能力。解析结果描述依赖图，由宿主决定执行顺序与权限。'] },
      { label:['Partial','部分解析'], input:'graph.resolve({ ids: ["reports::view"] })\n\nreports::view requires shared::schema',
        steps:[['Select capability','选定能力'],['Look up required target','查找依赖目标'],['Report unresolved edge','返回未解析依赖']],
        result:'partial\nshared::schema · target_unavailable',
        explanation:['The shared Provider is absent in the verified fixture. A resolved root can still have a missing dependency.','实测样例没有加载 shared Provider。根能力已解析时仍可能有缺失依赖。'] },
    ],
  },
  'schema-dsl': {
    version:'3.0.5',
    topic:['Field rules at the input boundary','输入边界的字段规则'],
    scenarios:[
      { label:['Valid input','有效输入'], input:'const page = s({ language: "en|zh-CN!" })\nvalidate(page, { language: "en" }).valid',
        steps:[['Declare required enum','声明必填枚举'],['Check submitted value','校验传入值'],['Accept input','接受输入']],
        result:'valid: true',
        explanation:['The language is present and matches one of the allowed values.','传入的语种字段存在，且属于枚举允许值。'] },
      { label:['Missing field','缺少字段'], input:'const page = s({ language: "en|zh-CN!" })\nvalidate(page, {}).valid',
        steps:[['Declare required enum','声明必填枚举'],['Check field presence','检查字段是否存在'],['Reject missing field','拒绝缺字段输入']],
        result:'valid: false\nRequired field: language',
        explanation:['The exclamation mark marks the enum as required. This is the missing-language case from the local regression.','感叹号表示枚举字段必填。这是本机回归中的缺语种用例。'] },
      { label:['Invalid value','不支持的值'], input:'const page = s({ language: "en|zh-CN!" })\nvalidate(page, { language: "fr" }).valid',
        steps:[['Declare required enum','声明必填枚举'],['Check submitted value','校验传入值'],['Reject invalid enum','拒绝枚举外的值']],
        result:'valid: false\nValue outside enum: fr',
        explanation:['A present field still has to match an allowed language.','即使字段存在，其值仍需符合枚举。'] },
    ],
  },
  'intent-runtime': {
    version:'3.0.0',
    topic:['Structured intent before host decisions','结构化意图与宿主决策'],
    scenarios:[
      { label:['Goal and constraint','目标与约束'], input:'intent.parse({\n  input: "Find invoice 42. Do not send it.",\n  fields: ["invoiceId"]\n})',
        steps:[['Read input','读取输入'],['Collect goal and constraint','保留目标与约束'],['Hand decision to host','交由宿主决策']],
        result:'Goal: find invoice 42\nConstraint: prohibit sending\nHost: check authorization',
        explanation:['This contract-shaped fixture retains root and node constraints. The host checks permission and resolves the business resource.','契约样例保留根级及节点级约束。真实权限和业务对象由宿主核对。'] },
      { label:['Missing identifier','缺少编号'], input:'intent.parse({\n  input: "Find the invoice. Do not send it.",\n  fields: ["invoiceId"]\n})',
        steps:[['Read input','读取输入'],['Inspect field results and issues','检查字段结果与问题'],['Request clarification','请求澄清']],
        result:'Issue: invoiceId missing\nConstraint retained: prohibit sending\nHost: clarify before dispatch',
        explanation:['This fixture demonstrates a follow-up when the selected field is missing. It does not run a model, send a message or dispatch a lookup.','样例展示所选字段缺失时如何追问。不会调用模型、发送消息或发起查询。'] },
    ],
  },
} satisfies Record<string,Demo>

export type DemoId = keyof typeof demos
const demoIds = Object.keys(demos) as DemoId[]

export function visibleHomeDemos(projects: readonly { id?: string; title: string }[]) {
  return demoIds.flatMap(id => {
    const project = projects.find(item=>item.id===id)
    return project ? [{ id, name:project.title }] : []
  })
}
export type { Scenario }
