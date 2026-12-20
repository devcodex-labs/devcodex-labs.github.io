# GitHub Pages release and recovery

The organization site's production target is https://devcodex-labs.github.io/. The production release workflow deploys through GitHub Actions to the `github-pages` environment. During T06 the site used the legacy `main:/` branch source. Preserve that historical baseline for the documented recovery exercise.

## Local candidate

1. Use Node.js 24.22.2, npm 11.19.1 and the committed lockfile. Run `npm ci --ignore-scripts` in a fresh checkout and `npm run verify`. Local development can reuse a verified dependency installation. Record the actual environment in the candidate report.
2. Review the loopback snapshot with `node scripts/preview-site.mjs`. For unpublished material, use `node scripts/review-content.mjs <private-directory>` and keep its sources and output outside the checkout. The preview pages use `noindex`.
3. Obtain written approval for exact public project records, founder wording and article files, languages, bylines and dates, except for eligible Engineering Daily articles covered by the standing authorization below. Promote only authorized public files from private review, prepare a clean commit and independently verify its tree.
4. From the approved public commit, build the candidate and run `npm run export -- --publication`. Verify indexable content pages, a standalone 404 with `noindex`, approved localized canonical URLs and matching RSS, sitemap and project discovery. Preserve a sorted per-file SHA-256 inventory of `out/`, the commit, the tree and the artifact hash.
5. Before any publication, refresh the set of public organization repositories with Pages and anonymously probe the independent project paths. Apply the case-folded prefix guard in `scripts/protected-pages.json` to every output file. Keep paths reserved when a project currently returns an error. The root robots configuration permits crawling independent project documentation.

## Authorized publication

1. Obtain separate permission for repository writes unless covered by the standing authorization below, and always obtain separate permission for switching the Pages source to GitHub Actions. Confirm the proposed source change and the currently served deployment before moving a branch or workflow. A task's approval to prepare a local candidate gives no remote approval.
2. Use an article-only push for eligible Engineering Daily releases. Use manual dispatch for other authorized releases and recovery. Both paths bind the build to a fixed commit and deploy the verified artifact. Keep the build and check job read-only. Give deployment permissions only to the later job bound to the Pages environment. Check the actual Pages environment protection rules before triggering the job. Any platform-required approval still applies. [GitHub Pages source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Deployment review](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments)
3. Run the actual remote Linux build and checks with the pinned runtime and authorized public contents. Identify the artifact from the verified commit and its recorded hash. Require explicit maintainer confirmation for deployment to the production URL except for the narrowly scoped Engineering Daily publication authorized below.
4. Verify anonymous access to the root and representative English and Chinese deep links, language alternates, static search assets, RSS, robots, sitemap and a real 404. Recheck every reserved project site against its own baseline status. Record the published commit, run, deployment and results.

### Standing authorization: unattended Engineering Daily publication

The maintainer authorizes unattended publication of DevCodex Labs Engineering Daily articles (2026-12-19). No per-article approval or separate human confirmation of the publication of an eligible article is required. This is a standing authorization for the public article and its ordinary production deployment, not for other site changes.

- Use only verified public technical evidence or material explicitly authorized for public disclosure. Exclude private projects and nonpublic company, customer, personal, credential and sensitive security information. Check facts, attribution, source links, translations, dates, duplicate content and privacy before committing.
- Restrict the automatic push to daily article files under `content/posts/`, including any strictly necessary existing article index updates within that directory. Project records, founder data, site functionality, deployment configuration, permissions, protected paths and other changes require separate authorization. Compare the intended main commit with the last verified deployment and confirm authorization for the full difference. Stop and report any unapproved or unverified unrelated changes.
- Run the normal local candidate checks and verify the exact source tree. Commit and push the article-only change normally to `main`. The push starts release mode for its event SHA without a separate API dispatch or article approval. The read-only build job requires a valid previous commit and a nonempty diff confined to `content/posts/`. A single push containing paths outside that directory fails the release check even if it also changes an article. The workflow retains its pinned Linux build, tests, publication export, artifact inventory, exact SHA binding, concurrency and permissions checks. Observe GitHub branch and Pages environment protections and stop if deployment cannot proceed.
- Verify the actual deployment, `/release.json` marker, localized article URLs and the existing independent project sites; report the article links, commit, workflow run and verification results. Never claim publication merely because the article or commit exists. If checks fail, preserve the draft and report the precise blocker; avoid duplicate commits and deployments.
- All other content, first launches, site code or configuration changes, Pages source changes and recovery retain their existing separate authorization and approval requirements.

### Manual dispatch

Manual releases on `main` use the `Release organization site` workflow with the complete reviewed commit as `expected_sha`. The workflow verifies and exports on Linux, inventories the exact site files, and submits that artifact to the existing `github-pages` environment. Supply `launch_date` for the first dated release so the workflow checks the article metadata and deployment day against that UTC date. Later articles keep their editorial publication dates.

```sh
gh workflow run release-pages.yml --ref main -f expected_sha="$REVIEWED_MAIN_SHA" -f mode=release
```

Use the run's `release-inventory` and `github-pages` artifacts to record the exact release. A successful deployment must also return the matching `/release.json` marker and the expected HTML over anonymous HTTPS.

## Recovery

Keep the exact prior successfully deployed artifact, repository commit, and Pages source configuration. Retain the historical legacy root HTML bytes and its verified source branch for first-release recovery. On a first-release incident, the approved recovery is to restore that prior deployment or source configuration and verify the anonymous homepage against its baseline hash. For later releases, redeploy the archived verified artifact through the authorized manual path.

Once `main` has advanced, use the workflow's recovery mode for the pre-T07 homepage. It extracts the only file from the verified legacy tree at `55ff380cfaf99ecfea022484914e1d8fa60d2f54`, checks its bytes and deploys it to the same Pages environment. The verified root SHA-256 is `062f32ddee9b4fc34530c5d433f14a01603bdc56929f23e44fb764366861374d`. Keep the Pages source in workflow mode during recovery. Verify the original root and the independently deployed documentation sites.

```sh
gh workflow run release-pages.yml --ref main -f expected_sha="$CURRENT_MAIN_SHA" -f mode=restore-legacy
```

In a local rehearsal, extract the frozen Git tree into an isolated directory, rebuild and compare every public preview file, then serve the previous root HTML and check its HTTP response against the observed legacy homepage. Only a separately authorized live exercise can verify routing precedence, CDN behavior, index changes and actual Pages recovery.
