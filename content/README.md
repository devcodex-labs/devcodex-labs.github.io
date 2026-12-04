# Public content

T02 will establish the validated manifest. Keep authoring inputs in these paths once their facts and publication scope have been confirmed.

| Path | Purpose |
| --- | --- |
| `site.json` | Brand, official origin, navigation, supported languages and SEO defaults |
| `founder.json` | Approved public profile and source references |
| `taxonomies.json` | Stable category, tag and series identifiers with localized labels |
| `projects/<slug>/project.json`, `en.md`, `zh-CN.md` | Verified project facts and localized detail |
| `posts/<id>/en.md`, `zh-CN.md` | Approved articles with validated front matter |
| `relations.json` | Evidence-backed project links and clearly identified conceptual relations |
| `redirects.json` | Explicit old-to-new URL mappings |
| `snapshots/github-public.json` | Reviewed public metadata with provenance and snapshot time |

Stable IDs and canonical slugs are distinct. Check references, language pairs, duplicates, dates, visibility and licensing at build time. Keep drafts and private material outside this public repository. See the [technical design](../docs/devcodex-labs-site-technical-design-v1.1.md) for the complete content contract.
