---
id: "trigger-and-acceptance-boundaries"
slug: "trigger-and-acceptance-boundaries"
lang: "en"
title: "Separating triggers from acceptance: from automated publishing to recoverable task progress"
summary: "How an article-only Pages push, scoped progress recovery in Codex Bridge, and a two-worker VextJS coverage check separate what starts work from what verifies it."
status: "published"
publishedAt: "2026-12-20"
updatedAt: null
author: "devcodex-labs"
category: "ai-engineering"
tags: ["review", "authorization", "validation", "observability"]
projects: ["codex-bridge", "vextjs"]
series: "system-boundaries"
seriesOrder: 9
featured: false
---

An article-only push can start a site release. Returning to a progress card can prompt it to read again. A release tag can start a coverage check. Each event gets work moving, and each system needs separate evidence before it can accept the outcome.

## A Pages push starts the release for one exact commit

DevCodex Labs moved routine article publishing from manual dispatch to an article-path trigger on `main`. Standing authorization defines which Engineering Daily articles can use the route. GitHub’s Pages environment still enforces its own deployment rules. An ordinary Git push starts the workflow without a separate API dispatch credential. The manual route remains available for separately authorized full-site releases and recovery. [Workflow change](https://github.com/devcodex-labs/devcodex-labs.github.io/commit/f35aac357a1e00abe84a4bc79650801166cacb4b) · [Release runbook](https://github.com/devcodex-labs/devcodex-labs.github.io/blob/f35aac357a1e00abe84a4bc79650801166cacb4b/docs/release-runbook.md)

Once the workflow starts, the build checks out the exact event SHA and verifies that the previous push commit is its ancestor. It reads the entire before-to-after path diff as NUL-separated entries with rename detection disabled. Moving a file across the article boundary therefore exposes both paths. A mixed push that starts the workflow fails this check. The pinned Linux build, tests, publication export and SHA-256 file inventory still run before deployment. The build has read-only repository access, and Pages write permissions are confined to the deploy job. Production concurrency remains in place, with cancellation of an in-progress release disabled. [Workflow source](https://github.com/devcodex-labs/devcodex-labs.github.io/blob/f35aac357a1e00abe84a4bc79650801166cacb4b/.github/workflows/release-pages.yml)

The push diff covers one update to `main`. The exported snapshot also contains changes already on the branch. The runbook therefore calls for a second comparison against the last verified deployment to establish that the entire difference is authorized. The first article-only run used the December 19 article and completed its build and deployment on December 20 UTC. [Successful push run](https://github.com/devcodex-labs/devcodex-labs.github.io/actions/runs/50568682292)

## Codex Bridge resumes progress reads after fresh verification

In Codex Bridge v1.2.6, a transient read failure or local offline signal pauses scheduled progress checks. Returning to a visible panel, regaining focus, or coming back online can prompt a bounded recovery read. Each panel keeps its original binding and shares one attempt across overlapping wake signals. Only a fresh, verified reply can restart the regular cadence for a visible, running Turn. Conversation actions still require their existing authorization. The panel can also show an explicit executor-reported blocker while preserving the separate native Turn status. [Release commit](https://github.com/devcodex-labs/codex-bridge/commit/93b3547321d7ff2aa8bc135ce9db292e84ec8323) · [Architecture](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.6/docs/architecture.md)

If a progress card is remounted after verified completion, it can retry after the previous hold expires, within the original offer deadline. The existing single-send rule still applies. A numbered automatic report can also be recovered when the trusted opening receipt is unavailable or incomplete. Before reading results, the host must verify where the notice came from and match the recovered scope and claim to the original authorized context. [v1.2.6 release notes](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.2.6)

GitHub published the stable release at 04:19 UTC on December 20, and npm listed the package at 04:24 UTC. The release and regression workflows both succeeded. The release notes record passing isolated tests for numbered recovery and observations of a normal Web reload and automatic message delivery on Android. Missing or partial opening receipts were tested only in isolation. The release notes leave the Android host identity unverified. A later README edit describes how the Bridge fits into a user-controlled work environment with existing tools, multiple devices and multiple sessions. That commit updates the documentation and diagrams. [npm metadata](https://registry.npmjs.org/@devcodex/codex-bridge/1.2.6) · [Release workflow](https://github.com/devcodex-labs/codex-bridge/actions/runs/50579741889) · [Regression workflow](https://github.com/devcodex-labs/codex-bridge/actions/runs/50579138220) · [README change](https://github.com/devcodex-labs/codex-bridge/commit/89010be4a93744bfe2910412f10cb479c0c80d7c)

## VextJS gives two coverage runs the same worker limit

A December 19 VextJS commit aligned the coverage invocation in final preflight on a GitHub Actions tag push with the one used by `main` CI. It still runs `npm run test:cov`, passing `--maxWorkers=2` for that release path. The thresholds stay the same. The updated contract test checks the worker flag and the conditions under which preflight adds it. [Preflight change](https://github.com/devcodex-labs/vextjs/commit/8fe3165674a2baba8413b3a055724212883b68ec)

The `main` CI run for that commit succeeded. That run covers the candidate revision on `main`. The effect on a successful tag-triggered release has yet to be observed. At the December 20 check, the public v2.2.1 tag, GitHub Release and npm version were unavailable. [Main CI run](https://github.com/devcodex-labs/vextjs/actions/runs/50494434123)

Across the three cases, each trigger has a bounded job. It starts a build at a specific commit, prompts a scoped read, or runs coverage under a fixed resource policy. The corresponding acceptance evidence is a verified deployment, a fresh reply under the original binding, or the result of the actual release workflow and a registry check.
