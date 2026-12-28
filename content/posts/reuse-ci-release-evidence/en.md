---
id: "reuse-ci-release-evidence"
slug: "reuse-ci-release-evidence"
lang: "en"
title: "Which CI results can a release reuse for the same commit?"
summary: "VextJS and Codex Bridge illustrate how source verification, package qualification, coverage, and release admission fit together."
status: "published"
publishedAt: "2026-12-28"
author: "devcodex-labs"
category: "application-data"
tags: ["validation", "review"]
projects: ["vextjs", "codex-bridge"]
featured: false
---

A release tag points to a commit that just passed tests on main. Does the release have to run the same tests again? Start with what each check proves. Source tests show that a commit met defined checks in a particular test environment. Consumers need the actual distribution package to verify its dependencies, exports, types, and installed behavior. Both questions remain even when the source files match exactly. Existing evidence can answer the source question when it is still valid for that candidate.

VextJS made this distinction explicit on main on December 28, 2026. Consider commit `7c41574`. Coverage succeeded but Node 22 integration failed. The follow-up, `e25b6e1`, changed the cold-restart test to use a fresh connection when probing the replacement worker, avoiding reuse of a connection from before the restart. Its main CI passed and its Coverage run was cancelled. The pair shows why a release needs to name the checks it depends on and verify that they ran for the candidate in question.

## Look up evidence by candidate commit

A Git commit SHA identifies the source tree and its history. When a tag points to B, a successful run for A can help investigate regressions. Even a single test edit calls for evidence tied to B. VextJS matches the repository, workflow, push event on `main`, and exact SHA. It also ties the jobs and steps to a specific run and attempt. A rerun keeps the run ID, so passing jobs from an earlier attempt cannot fill gaps in the current one.

The selector looks past the overall status. It checks concrete results for Node 20 and 22 typing, builds, unit and integration tests, Node 22 end-to-end and package contracts, and the aggregate package admission job. Public exports, documentation source contracts, and adapter startup are among the required package steps. A job name on a run page can coexist with skipped steps. VextJS also distinguishes website jobs from package jobs. A website-only failure permits reuse only when the package evidence is complete. The release retains its own documentation build gate.

**Figure 1 · Source evidence comes before package qualification.** Simplified VextJS main-branch workflow. A known package failure stops source admission. Insufficient evidence requires a new check for the same commit.

~~~mermaid
flowchart TD
  accTitle: Source evidence and package qualification in VextJS
  accDescr: Reuse successful required checks for the exact commit, or rerun when evidence is missing. A known package failure blocks admission. An admitted source still needs the frozen package to be tested.
  A["Candidate commit"] --> B["Inspect main CI"]
  B --> C["Pass or rerun passes"]
  B --> D["Known failure blocks"]
  C --> E["Freeze and test package"]
~~~

A matching commit is only one prerequisite for reuse. Suppose the team replaces a simple package installation check with a check that installs and invokes the public entry point on two runtime versions. A previous pass can still be for the right commit and lack the new assertion. Write down the inputs, environment, and result each gate requires, then compare them with what the old jobs actually record. VextJS matches known workflows, required jobs, and their steps. In a project with external services, decide whether service versions and test settings must also be pinned. When those conditions change independently, rerun the affected check.

## Retest missing evidence and fix known failures

A tag can appear before the main run is visible. The selector allows a short wait for the record and a bounded wait for an active run. If the current attempt cannot provide complete evidence, such as when no run matches or required jobs were cancelled, the release checks the same candidate on Node 20 and 22. Both sets must pass for admission. A known package failure must stop the release. A missing-evidence branch cannot stand in for resolving that failure. Before publishing, VextJS checks the reused run and attempt again. After fallback tests, it also checks when possible whether a late main result exposed a real failure.

For this article, the selector from the pinned source read real GitHub run and job records. For `7c41574` it returned `blocked` because the Node 22 integration job failed. For `e25b6e1` it returned `reuse`, tied to the passing run and attempt. For the earlier 2.2.6 release commit it returned `fallback` because main package jobs had been cancelled. These are read-only checks using the December 28 rules. The actual 2.2.6 release predates that change. Its successful run includes two source-verification jobs and the external consumer matrix. Public fixtures cover a missing run or different SHA separately, without carrying A’s success into B’s checks.

Coverage provides another signal. It runs tests and measures which code was exercised, which helps locate areas the suite misses. The two main runs show that a passing Coverage job can coexist with a failed package integration test. Separating Coverage from admission works here because the required behavior checks still gate the package. A cancelled report also supplies no basis for claiming that coverage rose or fell. If a product explicitly requires a coverage threshold before release, keep that requirement as a named gate.

## The distribution package needs its own evidence

After admitting the source, VextJS freezes one package candidate and pins the consumer source revision. Windows and Ubuntu consumers on Node 20 and 22 qualify that same candidate. The release aggregates the evidence and checks the artifacts and validation for the current attempt. Replacing the artifact or packing it again changes what those receipts apply to. A receipt from an earlier installation cannot establish that the replacement artifact works, even if the source commit is unchanged.

**Figure 2 · Two sets of evidence meet before publication.** Teaching sequence. Source admission arrives first. The frozen package generates its own installation evidence.

~~~mermaid
sequenceDiagram
  accTitle: Source admission and frozen package installation
  accDescr: The release first obtains admission for the candidate source. After the package is frozen, a consumer tests it. Both sets of evidence are checked before publishing.
  participant R as Release
  participant V as Checks
  R->>V: Check source
  V-->>R: Source admitted
  R->>V: Frozen package
  V-->>R: Install evidence
  R->>R: Check and publish
~~~

Codex Bridge chose a different policy on main the same day. Daily CI resolves the stable Codex CLI version once and uses it across Ubuntu, Windows, and both macOS architectures, so the platform jobs see the same dependency version. A stable release still runs Ubuntu core tests and Windows frozen-package checks and consults verifiable daily CI evidence for the candidate. Known failures and unverified results block. A missing run, a queued job, or a confirmed hosted runner allocation outage can remain explicitly untested or incomplete. Such statuses supply no platform pass. This design keeps the release’s own core and artifact checks while allowing some additional platform evidence to remain incomplete. It uses no two-cell fallback like VextJS. The workflow change on main also came after the published 1.2.12.

Start with three cases when designing your own reuse rule. A passed every required check, so its evidence can be reused. B failed a real integration check, so it is blocked even with a completed coverage report. C has no result yet, so follow the defined verification policy and preserve uncertainty in the record. When the tag moves to D, the previous successes do not move with it. Finally, change the candidate package bytes and check that the old installation receipt no longer applies. These cases test whether evidence belongs to the current candidate, which matters more than counting how many commands the pipelines share.

Keep a record that makes the decision traceable: the candidate SHA, the reused run and attempt, the reason for the decision, and the identity of the package that was tested. When a release stops, the person handling it can tell whether to fix a known failure, wait for CI, or verify the candidate in a fallback. A small project with a short suite may find it easier to run the checks directly in the release. Reuse makes sense when the cost or wait is worth the extra work of matching evidence.

On Node.js 24.22.2, 30 focused public VextJS tests and 8 focused Codex Bridge tests passed locally. They cover selection and gates, including attempts, known failures, and missing evidence. The read-only probes created no tags, releases, or new deliveries. No timing savings or production outcomes were measured, and neither project’s first future shipment under the changed workflow was exercised here.

- [VextJS Coverage separation](https://github.com/devcodex-labs/vextjs/commit/82c9ec73ce8017b47b140c0d810723f7b5ab04cd)
- [VextJS release evidence implementation](https://github.com/devcodex-labs/vextjs/blob/e25b6e1821fcd6fbc5411ea87b7c8a20fd26dcc8/scripts/release-source-evidence.mjs)
- [VextJS release workflow](https://github.com/devcodex-labs/vextjs/blob/e25b6e1821fcd6fbc5411ea87b7c8a20fd26dcc8/.github/workflows/release.yml)
- [Failed integration check](https://github.com/devcodex-labs/vextjs/actions/runs/52243365004/job/161558303992)
- [Passing CI after the test revision](https://github.com/devcodex-labs/vextjs/actions/runs/52257184352)
- [Actual v2.2.6 release run](https://github.com/devcodex-labs/vextjs/actions/runs/52236761796)
- [Codex Bridge daily matrix version resolution](https://github.com/devcodex-labs/codex-bridge/commit/5f9f437e3e74537b915f46fca2eae88f922f1f18)
- [Codex Bridge stable release change](https://github.com/devcodex-labs/codex-bridge/commit/9ce242c6912c807066da9fb3dec2213d045a04ba)
