import { useState, type ReactNode } from 'react'
import { WorkflowDiagram } from './WorkflowDiagram.js'

function Essay({label, title, children}: {label?:string; title:string; children:ReactNode}) {
  return <section className="essay">
    <div>{label && <div className="micro">{label}</div>}<h2>{title}</h2></div>
    <div>{children}</div>
  </section>
}

// Preset interpretations only. This example never calls a model or an order service.
function IntentExample({zh}:{zh:boolean}) {
  const t = (en:string, cn:string) => zh ? cn : en
  const [active,setActive] = useState(0)
  const examples = [
    { label: t("Keep a constraint", "保留限制"), request: t("“Check order 000123. Don’t cancel it.”", "“查一下订单 000123，先别取消。”"), fields: [
      [t("Goal", "目标"), t("Look up order 000123", "查询订单 000123")],
      [t("Restriction", "限制"), t("Do not cancel the order", "不允许取消订单")],
      [t("Open question", "待确认"), t("None", "无")],
    ] },
    { label: t("Missing details", "信息不足"), request: t("“Change the shipping address on this order.”", "“帮我改一下这张订单的收货地址。”"), fields: [
      [t("Goal", "目标"), t("Change the delivery address", "修改收货地址")],
      [t("Known", "已知信息"), t("No order number or address supplied", "这句话没有给出订单号或地址")],
      [t("Open question", "待确认"), t("Which order? What is the new address?", "哪一笔订单？新地址是什么？")],
    ] },
  ] as const
  return <aside className="spec">
    <div className="spec-head"><img src="/assets/studio/intent-runtime.webp" alt=""/>
      <strong>Intent Runtime</strong><small>{t('Example','解析示意')}</small>
    </div>
    <div className="switches">{examples.map((example,i)=>
      <button type="button" key={i} aria-pressed={active===i} onClick={()=>setActive(i)}>{example.label}</button>
    )}</div>
    <div aria-live="polite">{examples.map((example,i)=>
      <div key={i} className="sample" hidden={active!==i}>
        <blockquote>{example.request}</blockquote>
        <dl>{example.fields.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      </div>
    )}</div>
  </aside>
}

export function ProjectOverview({id,zh}:{id:string;zh:boolean}) {
  const t = (en:string, cn:string) => zh ? cn : en
  if (id === 'flowkit') return <div className="detail-text">
    <Essay label={t("WORKFLOW EXAMPLE", "工作流示例")} title={t("Make the checks part of the workflow", "把发布前的检查写进流程")}>
      <p>{t("An editor can check a draft while a researcher verifies its sources. The two reviews can run in parallel, but the draft should reach its author for sign-off only when both pass.", "比如，文章写完后，编辑可以校对文字，研究员可以核对来源。两项检查可以同时进行，但只要有一项没通过，就不能交给作者确认发布。")}</p>
      <WorkflowDiagram zh={zh} scenario="editorial"/>
      <p>{t("This is a design example for V2. A new article could use the same review criteria and keep a separate record of its results.", "这是 V2 想要表达的规则。换一篇文章，审核标准可以沿用，每次检查的结果则单独保存。")}</p>
    </Essay>
    <Essay title={t("Three design goals", "三个设计方向")}>
      <div className="stages">
        <div><b>01</b><div>
          <h3>{t("Define the workflow", "定义流程")}</h3>
          <p>{t("Describe the inputs, dependencies and completion criteria for each step. Each run has its own inputs and results.", "写清每一步需要的输入、前后依赖和完成条件。流程定义可以复用，每次执行有自己的输入和结果。")}</p>
        </div></div>
        <div><b>02</b><div>
          <h3>{t("Draft it in plain language", "用自然语言起草")}</h3>
          <p>{t("The Author Skill would draft a workflow from a goal, ask about missing conditions and return a version for review.", "让 Author Skill 根据目标起草流程，遇到缺失的条件先追问，再把可检查的版本交给人确认。")}</p>
        </div></div>
        <div><b>03</b><div>
          <h3>{t("Run it in the host", "由宿主完成实际工作")}</h3>
          <p>{t("The host would use its tools to do the work. FlowKit would apply the workflow rules to decide which results to accept and which steps may follow.", "让宿主使用已有工具完成任务。FlowKit 负责根据流程规则判断结果能否被接纳，以及接下来可以做什么。")}</p>
        </div></div>
      </div>
    </Essay>
    <Essay title={t("From V1 to V2", "从 V1 到 V2")}>
      <p>{t("V1 explored workflow authoring, static checks and host execution. Its code and designs are archived. V2 revisits how a workflow is expressed, generated and executed.", "V1 探索了从任务描述生成工作流、静态检查和宿主执行，相关代码与设计已归档。V2 从头梳理工作流的表达方式、生成过程与执行边界。")}</p>
      <p>{t("The first validation target is Codex CLI. Planned checks cover ordering, joining parallel tasks and recovery after interruptions. These V2 goals still need to be verified.", "第一阶段计划在 Codex CLI 中验证，重点关注执行顺序、并行任务汇合和中断后的恢复。以上是研发目标，尚未完成 V2 验收。")}</p>
      <div className="related-r4"><a className="ink" href={(zh?"/zh":"")+"/projects/devcodex/"}>{t("Related work · DevCodex for software engineering →", "延伸阅读 · AI 软件工程框架 DevCodex →")}</a></div>
    </Essay>
  </div>
  if (id === 'devcodex') return <div className="detail-text">
    <Essay label={t("AI ENGINEERING　/　EXAMPLE", "AI 软件工程　/　开发示例")} title={t("When is a fix actually done?", "一次修复，怎样才算完成？")}>
      <div className="stages">
        <div><b>01</b><div>
          <h3>{t("Set the scope", "确认边界")}</h3>
          <p>{t("“Look into this payment callback” could mean read-only analysis or a fix. Identify the goal and use project rules to establish the scope.", "同样是「看看支付回调」，只读分析和修复缺陷的权限不同。先识别任务目标，再结合仓库里的项目规范确定范围。")}</p>
        </div></div>
        <div><b>02</b><div>
          <h3>{t("Choose a workflow and skills", "按任务选择工作流和技能")}</h3>
          <p>{t("A fix starts with reproducing the issue, finding the cause and testing the change. DevCodex selects skills by stage. The coding host reads files, makes changes and runs commands.", "修复任务需要复现问题、定位原因和验证改动。DevCodex 按阶段选择技能，实际读取、修改和运行命令由编码工具完成。")}</p>
        </div></div>
        <div><b>03</b><div>
          <h3>{t("Check evidence against the request", "对照验收条件检查证据")}</h3>
          <p>{t("If duplicate notifications should take effect only once, inspect the result after delivering the same notification twice. Record failed, untested and passed conditions separately.", "如果目标是让重复通知只生效一次，就要看同一条通知送达两次后的实际结果。失败、未测和已通过的条件分别记录。")}</p>
        </div></div>
      </div>
    </Essay>
    <Essay title={t("One process across coding tools", "换一个编码工具，沿用同一套方法")}>
      <p>{t("DevCodex supports Codex, Claude Code, GitHub Copilot, Gemini CLI, Grok and Cursor. Project profiles, task records and checkpoints let a later session see what was verified and what remains open.", "DevCodex 支持 Codex、Claude Code、GitHub Copilot、Gemini CLI、Grok 和 Cursor。通过项目配置、任务记录和检查点，下一次会话可以查到哪些改动已经验证，还有哪些条件需要处理。")}</p>
      <div className="measures">
        <div><b>6</b>{t('Coding hosts','编码工具')}</div>
        <div><b>8</b>{t('Workflows','任务工作流')}</div>
        <div><b>80+</b>{t('Specialist skills','专业技能')}</div>
      </div>
    </Essay>
  </div>
  if (id === 'intent-runtime') return <div className="detail-text">
    <Essay label={t("INTENT PARSING　/　INTERACTIVE EXAMPLE", "意图理解　/　交互示例")} title={t("What does “don’t cancel” change?", "一句「先别取消」，该怎么理解？")}>
      <p>{t("An order number and an action can leave out the one thing the user ruled out. Compare these requests to see what an application needs to keep.", "只提取订单号和动作，容易漏掉用户明确禁止的操作。切换下面的两个例子，看看应用还需要保留哪些信息。")}</p>
      <IntentExample zh={zh}/>
      <small className="fine">{t("Two preset examples. No model is called and no order is changed.", "两组预设示例，仅演示解析逻辑。不会调用模型或操作订单。")}</small>
    </Essay>
    <Essay title={t("After parsing", "理解请求之后")}>
      <p>{t("Keep the leading zeros in order number 000123. If the order or address is missing, the application can ask for details. The caller decides whether to authorize a change and invoke a tool.", "订单号 000123 应保留前导零。缺少订单或地址信息时，应用可以先追问。是否有权修改、是否调用工具，由接入方判断。")}</p>
    </Essay>
  </div>
  return null
}
