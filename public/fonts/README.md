# Self-hosted fonts

The existing design's Inter, Geist Mono, Noto Sans SC and LXGW WenKai TC families remain in use. CSS variable names, normal style and the requested weights are preserved. The assets are served locally from `/fonts`, with `font-display: swap`; no font provider is contacted during a Next build.

`SOURCES.json` lists the exact Fontsource package versions and original archive SHA256 values. The original licenses are in `licenses/`. WOFF2 files are copied unchanged; CSS keeps the source Unicode ranges and selects the required normal weights/subsets. Duplicate legacy WOFF fallback formats and unrequested italic/weight faces are omitted.
