# Site content

The repository content root is the public allowlist. Keep draft, review and personal files outside the checkout. Generated manifests go under the ignored .site-content directory. The public export accepts only the manifest generated for the normal checkout.

- site.json has the canonical origin, public site name and translations.
- founder.json can supply an approved public author, introduction, avatar and links.
- taxonomies.json collects categories, tags and series as separate lists of stable IDs and translated titles.
- projects/<slug>/project.json contains approved project facts. Include en.md and zh-CN.md only for the locales declared in the record. The slug equals the enclosing folder.
- posts/<id>/<en|zh-CN>.md uses YAML Front Matter. Published dates are YYYY-MM-DD. A translation can reference the same stable ID in the other language. Localized slugs can differ. New public entries require prior approval, except eligible Engineering Daily articles covered by the maintainer's [standing authorization for unattended publication](../docs/release-runbook.md#standing-authorization-unattended-engineering-daily-publication). An article-only push to main starts the release for its exact commit. Keep unrelated changes in a separate push. Public-content validation and confidentiality requirements apply to every article.
- relations.json records evidence-backed edges. redirects.json maps legacy paths to existing routes without claiming a project-site prefix.
- snapshots/github-public.json optionally stores the latest accepted metadata snapshot. It never confers publication approval.

Run npm run content to validate and compile. Run npm run verify to build and verify the local static candidate. Markdown allows GFM and math, and validates content links and approved local raster images under /assets/content/. Fenced diagrams retain readable source.

After building, run node scripts/review-content.mjs <private-review-directory> with a separate content/ and optional assets/content/ inside a directory outside the checkout. That candidate allows review-status records and generates a separate noindex out directory. No review records enter the public candidate.

After compiling approved public content, run node scripts/sync-github-content.mjs <external-candidate-file> for anonymous read-only metadata. A failed or limited response leaves the prior candidate intact. Review the diff before accepting a candidate as snapshots/github-public.json.
