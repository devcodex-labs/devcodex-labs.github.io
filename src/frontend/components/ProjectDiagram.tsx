import { useId } from 'react'

type Label = readonly [en: string, zh: string]
type Node = readonly [x: number, y: number, w: number, label: Label, kind?: 'accent' | 'store']
type Trace = readonly [path: string, dashed?: boolean]
interface Diagram {
  description: Label
  nodes: readonly Node[]
  traces: readonly Trace[]
  zone?: { x: number; y: number; width: number; height: number; label: Label }
  note?: readonly [x: number, y: number, label: Label]
}

const diagrams: Record<string,Diagram> = {
  vextjs: {
    description: ['An HTTP request reaches the route and shared service, then branches to HTML or JSON.','HTTP 请求经过路由与共享服务，随后返回 HTML 或 JSON。'],
    nodes: [[38,39,62,['HTTP','HTTP']], [113,39,63,['Route','路由']], [187,39,64,['Service','服务'],'accent'],
      [270,20,54,['HTML','HTML']], [270,58,54,['JSON','JSON']]],
    traces: [['M69 39H81'], ['M145 39H154'], ['M219 39H229V20H242'], ['M229 39V58H242']],
  },
  'codex-bridge': {
    description: ['ChatGPT sends a request through an authorized private connection to Bridge and local Codex. The local host enforces approval and returns evidence.','ChatGPT 经获授权的私有连接到达 Bridge 与本机 Codex。本机控制批准并回传证据。'],
    zone: {x:151,y:5,width:146,height:67,label:['Local boundary','本机边界']},
    note: [89,76,['Evidence return','回传证据']],
    nodes: [[36,38,66,['ChatGPT','ChatGPT']], [112,38,68,['Connector','私有连接']], [184,38,56,['Bridge','Bridge'],'accent'],
      [260,38,61,['Codex','Codex']]],
    traces: [['M69 38H77'], ['M146 38H155'], ['M212 38H228'], ['M260 51V62H36V52',true]],
  },
  monsqlize: {
    description: ['Collection or Model queries use the selected cache policy and query MongoDB when needed.','Collection 或 Model 查询按缓存策略读取，必要时访问 MongoDB。'],
    nodes: [[49,20,83,['Collection','Collection']], [49,58,83,['Model','Model']], [151,39,86,['Cache policy','缓存策略'],'accent'],
      [258,39,75,['MongoDB','MongoDB'],'store']],
    traces: [['M91 20H103V39H107'], ['M91 58H103V39'], ['M194 39H218']],
  },
  devcodex: {
    description: ['A task is scoped, bound to a candidate and checked. Evidence passes into the handoff to the coding host.','任务界定范围，绑定候选并验证，随后向编码宿主交接证据。'],
    nodes: [[44,32,68,['Task scope','任务范围']], [151,32,94,['Candidate','固定候选'],'accent'], [255,32,82,['Verify','验证']],
      [151,66,102,['Evidence handoff','证据交接']]],
    traces: [['M79 32H102'], ['M199 32H213'], ['M255 44V66H204'], ['M99 66H44V46',true]],
  },
  'capability-graph': {
    description: ['A provider declares a capability and its requires edges. The resolver reports a complete or partial result.','Provider 声明能力及 requires 依赖边，解析器给出完整或部分结果。'],
    nodes: [[48,37,86,['Provider','Provider']], [151,37,93,['Capability','能力'],'accent'],
      [254,17,85,['Requires','依赖']], [254,60,85,['Result','解析结果']]],
    traces: [['M92 37H103'], ['M198 37H205V17H210'], ['M254 30V46',true], ['M198 37H205V60H210']],
  },
  'intent-runtime': {
    description: ['Input is parsed into goals, constraints and issues. Authorization and execution stay with the host.','输入被解析为目标、约束和待解决项。授权与执行留在宿主。'],
    nodes: [[37,39,64,['Input','输入']], [123,39,75,['Parse','解析'],'accent'], [244,13,97,['Goal','目标']],
      [244,39,97,['Constraints','约束']], [244,65,97,['Issues','待解决项']]],
    traces: [['M70 39H84'], ['M161 39H176V13H195'], ['M176 39H195'], ['M176 39V65H195']],
  },
  'schema-dsl': {
    description: ['Schema rules and an input record reach validation. The result is valid or includes field errors.','Schema 规则与输入记录进入校验，返回通过或字段错误。'],
    nodes: [[45,19,79,['Schema','Schema']], [45,59,79,['Input record','输入记录']], [151,39,83,['Validate','校验'],'accent'],
      [254,19,85,['Valid','通过']], [254,59,85,['Errors','字段错误']]],
    traces: [['M85 19H98V39H107'], ['M85 59H98V39'], ['M193 39H202V19H210'], ['M202 39V59H210']],
  },
  cachehub: {
    description: ['A key reads from cache; a miss reaches the read-through loader. Tags can invalidate cached results.','按键读取缓存，未命中交给读穿加载器。标签可让缓存结果失效。'],
    nodes: [[34,34,57,['Key','键']], [128,34,83,['Cache','缓存'],'store'], [248,17,89,['Hit','命中'],'accent'],
      [248,54,89,['Miss loader','未命中加载']], [128,66,90,['Invalidation','标签失效']]],
    traces: [['M63 34H85'], ['M171 34H183V17H203'], ['M183 34V54H203'], ['M128 54V48',true]],
  },
  'permission-core': {
    description: ['A trusted subject and role bindings feed the action/resource check, which returns allow or deny.','可信主体与角色绑定进入动作和资源检查，返回允许或拒绝。'],
    zone: {x:99,y:7,width:104,height:64,label:['Tenant scope','租户范围']},
    nodes: [[47,19,84,['Subject','可信主体']], [47,58,84,['Role bindings','角色绑定']], [151,43,95,['Action/resource','动作／资源'],'accent'],
      [254,20,84,['Allow','允许']], [254,59,84,['Deny','拒绝']]],
    traces: [['M90 19H96V43H102'], ['M90 58H96V43'], ['M199 43H205V20H211'], ['M205 43V59H211']],
  },
}

export default function ProjectDiagram({ id, zh }: { id: string; zh: boolean }) {
  const marker = useId().replace(/[^a-z0-9_-]/gi,'')
  const graph = diagrams[id]
  if (!graph) return null
  const lang = zh ? 1 : 0
  return <svg className="r05-diagram" viewBox="0 0 304 80" role="img" aria-label={graph.description[lang]}>
    <defs><marker id={marker} markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto">
      <path d="M0 0L5 2.5L0 5z" className="r05-arrowhead" />
    </marker></defs>
    {graph.zone && <g className="r05-diagram-zone">
      <rect x={graph.zone.x} y={graph.zone.y} width={graph.zone.width} height={graph.zone.height} rx="8" />
      <text x={graph.zone.x+8} y={graph.zone.y+12}>{graph.zone.label[lang]}</text>
    </g>}
    {graph.traces.map(([path,dashed])=><path key={path} d={path} className={dashed?'r05-trace dashed':'r05-trace'} markerEnd={'url(#'+marker+')'} />)}
    {graph.note && <text className="r05-diagram-note" x={graph.note[0]} y={graph.note[1]}>{graph.note[2][lang]}</text>}
    {graph.nodes.map(([x,y,width,label,kind])=><g key={label[0]} className={'r05-diagram-node '+(kind ?? '')}>
      <rect x={x-width/2} y={y-12} width={width} height="24" rx={kind==='store'?9:5} />
      <text x={x} y={y} dominantBaseline="central" textAnchor="middle">{label[lang]}</text>
    </g>)}
  </svg>
}
