---
id: "evidence-based-task-completion"
slug: "evidence-based-task-completion"
lang: "en"
title: "One Task, Multiple Stages: Evidence-Based Completion in AI Engineering"
summary: "Codex Bridge v1.2.8 offers a concrete example of using candidate identity, review verdicts, and command receipts to govern stage transitions."
status: "published"
publishedAt: "2026-12-24"
updatedAt: null
author: "devcodex-labs"
category: "ai-engineering"
tags: ["review", "validation", "authorization"]
projects: ["codex-bridge"]
series: "system-boundaries"
seriesOrder: 13
featured: false
---

Imagine a routine fix. An implementer changes output validation, a reviewer checks the empty-input behavior, and a verifier gets a green result. The implementer then changes one more line of null handling. All three reports can be accurate and still describe different file contents. When several sessions share a working directory, Git HEAD can stay put while the bytes reviewed and tested have already changed. A maintainer needs to know which candidate passed which checks and whether the next stage can start.

Codex Bridge v1.2.8 takes a deliberately bounded approach. A read-only task progress card follows an approved plan across Turns, or native execution rounds, within a verified task binding. An optional plan session evaluates whether there is enough evidence for a stage transition after the user has confirmed the plan. Tests for the progress card check that it can keep reading across binding revisions and that it never starts work. The optional plan has its own action entry point on a compatible client. [Read-only card test](https://github.com/devcodex-labs/codex-bridge/blob/d6609350457be67f90b80033616b722db934e6cc/tests/task-handoff.test.mjs#L424) · [v1.2.8 release notes](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.2.8)

## Agree on the evidence each stage owes

The optional flow has three stages: implementation, independent review, and verification. Before confirmation, the plan names each stage's input, its required command, and the files in scope for the candidate. It binds the roles to registered execution contexts. The implementer produces the candidate, the reviewer issues a verdict from a read-only execution scope, and the verifier runs an agreed check against the same candidate. Giving review to a distinct role makes it possible to ask separately whether the intended change was made and whether the counterexamples were considered. [Architecture for the released version](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.8/docs/architecture.md#optional-approved-task-plan)

**Figure 1 · Stages and handoff evidence.** Conceptual diagram. Confirmation fixes the scope of work. Implementation establishes the candidate fingerprint used by both later stages.

```mermaid
flowchart TD
  accTitle: Stages and handoff evidence
  accDescr: The user confirms the inputs and scope. Successful implementation fixes the candidate fingerprint. Independent review and verification use that candidate before user acceptance.
  A["Confirm scope"] --> B["Implement"]
  B -->|"Bind candidate"| C["Review"]
  C -->|"Pass for this candidate"| D["Verify"]
  D -->|"Pass for this candidate"| E["User acceptance"]
```

The stage gate checks the native execution result, the actual input, and the command record. The matching Turn must contain exactly one command record matching the agreed command text and working directory. That command must have completed with exit status zero. This catches a mismatch easily hidden by “tests passed.” The executor may have run tests in another directory or another stage, or used a convenient substitute. An agreed command can also pass while leaving an important regression unchecked. Its result covers the behavior it actually exercises. [Native stage evidence checks](https://github.com/devcodex-labs/codex-bridge/blob/d6609350457be67f90b80033616b722db934e6cc/src/bridge.mjs#L1318-L1360)

For the empty-input fix, a team could use an existing regression check as the verification gate, then ask the reviewer whether the test asserts both the empty-input output and compatible behavior for nonempty input. Give the reviewer a counterexample as well: removing the fix must make the check fail. This illustrative acceptance criterion exposes a common weak test, where the program stays up but still writes the wrong value.

## Fix the review target and check it again before dispatch

When a candidate is already a committed, reproducible tree, a team can use its commit or tree as the basis for review. Bridge's optional plan can hand off working files immediately after implementation. Once implementation evidence meets the gate, it fingerprints the explicitly listed files and checks the candidate again at handoffs and dispatch. The v1.2.8 limit is 32 files and 4 MiB total. That fits a small change whose candidate can be enumerated. If generated files, configuration, or other dependencies that affect the outcome fall outside the list, the fingerprint cannot establish that the whole environment stayed the same. For a larger task, a reproducible artifact with fixed inputs may provide a more suitable acceptance target. [Candidate snapshot and rechecks](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.8/src/task-plan.mjs)

A shared checklist is cheaper when one maintainer keeps the whole change in view. A plan with candidate-bound gates earns its overhead when people resume work in another session or several roles have access to a mutable checkout. It also matters when the next stage has side effects, such as producing an artifact that another team will pick up. The narrower contract makes it possible to distinguish a failed check on a known candidate from a check whose inputs are still unknown. The former calls for an engineering change or a fix to the check. For the latter, first establish which candidate and command were involved.

Independent review also owes a clear verdict tied to that fingerprint. This is the minimal response shape requested by the v1.2.8 source, with a placeholder digest. Bridge checks the matching native final answer for a single structured verdict and verifies the candidate digest. A zero exit code cannot start verification when the verdict is missing, belongs to another candidate, or reports failure. [Review input contract](https://github.com/devcodex-labs/codex-bridge/blob/d6609350457be67f90b80033616b722db934e6cc/src/task-plan.mjs#L314-L323) · [Verdict check](https://github.com/devcodex-labs/codex-bridge/blob/d6609350457be67f90b80033616b722db934e6cc/src/bridge.mjs#L1346-L1360)

```json
{"verdict":"pass","candidateDigest":"<candidate SHA-256 fingerprint>"}
```

**Figure 2 · Decisions at the gate.** Conceptual diagram. Reconcile an uncertain receipt against the original attempt. Stop at the current boundary when the evidence or candidate fails to match.

```mermaid
flowchart TD
  accTitle: Decisions at the gate
  accDescr: Once the receipt is confirmed, check the stage evidence and candidate. A mismatch stops advancement. Pending or unknown receipts call for a read-only check of the original attempt.
  A["Check native receipt"] -->|"Confirmed"| B["Evidence + candidate"]
  A -->|"Uncertain"| C["Read original attempt"]
  B -->|"Match"| D["Allow next step"]
  B -->|"Mismatch"| E["Stop"]
```

Checking at the handoff has a cost. The plan lives in an in-memory session for at most 30 minutes and needs a client that can present server-initiated confirmation and retain the MCP session. Even a small candidate edit can halt the affected stage. That keeps yesterday's verdict from silently becoming today's approval. If a request has gone out and its receipt is unresolved, dispatching again can duplicate the work. First reconcile the original attempt by reading its receipt. After cancellation, a late receipt can clarify what happened while the plan stays cancelled. [Plan session, cancellation, and receipts](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.8/docs/architecture.md#optional-approved-task-plan)

## Verify the gates in CI and the full flow on the host

The v1.2.8 tag resolves to `d660935`. Its stable-release run passed verification jobs on Ubuntu, Windows, and macOS on ARM and Intel. The tagged commit synchronizes the AP-02 pending-receipt test so it observes the pending state after the simulated native dispatch has occurred and its reply is being held. The test uses real MCP SDK confirmation over an HTTP session and a fixture for native execution. The positive case runs through all three stages. Negative cases include a missing review verdict, a digest mismatch, candidate changes just before dispatch or during verification, and a late receipt after cancellation. The test shows how those transitions resolve and whether the next stage stays unstarted. [Synchronization change](https://github.com/devcodex-labs/codex-bridge/commit/d6609350457be67f90b80033616b722db934e6cc) · [Test source](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.8/tests/bridge.test.mjs#L1083) · [Stable release run](https://github.com/devcodex-labs/codex-bridge/actions/runs/51486232778)

The later four-platform regression run at `9f629b2` also passed. That commit directly changes validation and tests for pagination links used to retrieve release regression records. Separately, the release notes report a connector refresh and status check after a restart of the Ubuntu Test instance. Each result has a defined scope. The same release notes call for separate host verification of the optional plan flow. Whether a real ChatGPT host can present confirmation, carry the same session forward, and correctly advance through reloads and interactions remains an open acceptance question. [Later commit](https://github.com/devcodex-labs/codex-bridge/commit/9f629b23ef39f43ff60cbc996292dc0117462f2e) · [Later regression run](https://github.com/devcodex-labs/codex-bridge/actions/runs/51502592883) · [Host coverage in the release notes](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.2.8)

**Figure 3 · Three claims with different evidence.** Conceptual diagram. Execution, stage acceptance, and final acceptance each have their own record within the task.

```mermaid
flowchart TD
  accTitle: Execution, stage acceptance, and final acceptance
  accDescr: The native result records execution status. The candidate and gate evidence support stage acceptance. The user decides final acceptance.
  A["Native result"] --> B["Candidate + gates"]
  B --> C["User decision"]
```

A host acceptance run needs observable checkpoints of its own. On a fresh plan, observe the confirmation, then verify that the correct candidate reaches review and that a rejection keeps verification from starting. Reload the host during a pending receipt and observe whether the client can recover evidence about the original attempt without dispatching another one. Record the host and version alongside the outcome. These are proposed acceptance checks for the remaining gap. The fixture results describe server-side behavior under controlled inputs.

## Start with the handoff most likely to drift

Record what a stage asserts, where to find the evidence, which candidate it applies to, and what invalidates it. Suppose candidate A passes review and the working directory changes to B. The verifier should identify the evidence missing for B. Once the scope of B is confirmed and the affected review and verification run against it, a maintainer can reconstruct the results for each candidate. If a receipt is temporarily unavailable, record what is missing and what is known, then return to the original attempt before deciding whether to advance.

| Question | Evidence to keep |
| --- | --- |
| Which execution actually finished? | The native Turn, working directory, agreed command, and exit status. |
| Which candidate did review and verification examine? | A shared candidate identity, the review verdict, and the observed verification result. |
| Who accepts the delivery, and what remains open? | The user's acceptance decision and any unverified environments, scenarios, or behavior. |

A team handing off work by ticket and CI can already use those records to find the next check it needs to run. When it later automates advancement, those same records can drive the stage gate. Make the evidence reconstructible after a candidate changes, then automate the repeated decision.
