# Public source assets

The founder profile uses the approved public [Rocky GitHub avatar](https://avatars.githubusercontent.com/u/175696301?v=4) for GitHub user `rockyshi1993` (ID `175696301`). The local JPEG is `content/founder/rocky.jpg`. Its SHA-256 is `bf200a652eb6d09161fdf95df12b93f9b0de00d80b14b0e14a372b7db587eb4b`.

`fonts/` contains WOFF2 subsets of Noto Sans SC and JetBrains Mono, both under SIL OFL 1.1. `fonts/sources.json` records the exact Google Fonts URLs, upstream license sources, byte sizes, and SHA-256 hashes. The exporter verifies and copies the stylesheet, referenced subsets and both licenses. Browsers select subsets by Unicode range and locally load the required files.

## Studio illustrations

The six local WebP illustrations in `studio/` are independent layers from
the approved DevCodex Labs sans-serif designs. Their small variants are
for narrow screens. The mark and six project symbols are decorative and
never carry a title or link by themselves. Only files registered in
`scripts/studio-assets.mjs` are eligible for the static export. Register
new art explicitly and check both page themes.
