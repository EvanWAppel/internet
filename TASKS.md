# TASKS — internet

`[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked.

All groups run **linear** (D-010). One branch and one PR per group, and a fresh-context review
before each merge to `main`. Target (proposed): live by Sunday 2026-12-27.

## G0 · Requirements
- [x] T-R01 Scaffold with `sys new`; import the artifact unchanged as `legacy/index.html`
- [x] T-R02 Create public `EvanWAppel/internet`, push, apply branch protection (2026-12-25)
- [x] T-R03 Interview; PRD, TASKS and DECISIONS drafted 2026-12-25
- [x] T-R04 Switch `CLAUDE.md`/`AGENTS.md` toolchain rules from Python to TypeScript (takes effect when Evan confirms D-001 by merging PR #1)
- [x] T-R05 Fold in the G0 review: four width regimes, hide/show gating, rAF clock contract, `bitsOf` wording, `measureText` branch coverage, ResizeObserver rule, both `letterSpacing` branches, Permissions-Policy and `no-transform` guard, Evan merges

## G1 · Scaffold
- [x] T-S01 pnpm + Vite + strict TS (ES2023) + Vitest (jsdom) + Biome; scripts `dev build test lint typecheck check`
- [x] T-S02 prek hooks: Biome, tsc, Vitest
- [x] T-S03 `.gitignore` for `node_modules/`, `dist/`, `.wrangler/`; `project.toml` `[commands]` to pnpm, `language = "typescript"`
- [x] T-S04 Pin Node (`.node-version`, `engines`) and pnpm (`packageManager`); Vite `assetsInlineLimit: 0`
- [x] T-S05 GitHub Actions CI (lint, typecheck, test, build); required check on `main` after it first runs (required since PR #2, 2026-12-26)

## G2 · Oracle
- [x] T-O01 Page harness and boot contract shared by legacy and TS (stubs per PRD: RAF, clock, IntersectionObserver, ResizeObserver, layout in four width regimes, rAF timestamps from the stubbed clock, IntersectionObserver hide/show, `matchMedia`, recording 2D context incl. offscreen canvas, `fonts.load`, pointer capture)
- [x] T-O02 Snapshot projection: visible text, ARIA attributes, SVG `innerHTML`, canvas trace; numbers quantized for committed files, exact in lockstep (D-009)
- [x] T-O03 Scenarios per PRD: hero playback, controls, scrub, drag, widths, reduced motion; each demo's inputs
- [x] T-O04 Record goldens; harness test asserts legacy matches its own goldens (27 scenarios, 2.0 MB)
- [x] T-O05 Fold in the PR #3 review: quantize floats inside canvas strings; per-frame DOM snapshots; browser-like context Proxy; prev at 1.2 s, hover, longer short-route runs, RTT label band; distinct offscreen names

## G3 · Pure modules (test-first)
- [x] T-M01 `src/util.ts`: `clamp`, `mix`, `sm`, colours, `R`/`Q`/`T`
- [x] T-M02 `src/hero/journey.ts`: steps, segment lengths, `t0`/`dur`/`total`, `at()`; cross-checked against legacy internals
- [x] T-M03 `find()` shortest path and `bitsOf()`; unit tests (cut links, no route, empty input → space, 4-byte cut that splits a multibyte character)

## G4 · UI (test-first, against goldens)
- [ ] T-U01 `src/styles.css` verbatim; `index.html` shell
- [ ] T-U02 Hero: paint, route line, controls, scrubber, drag, frame loop
- [ ] T-U03 Demos: rtt, loss, routing, switch, bits; reference section
- [ ] T-U04 Page golden test green (lockstep on every canvas call and per-frame DOM state; reads golden files directly, never `toMatchFileSnapshot`, so `vitest -u` can't let the TS page rewrite them); CSS parity test. Give no canvas an id that legacy's doesn't have

## G5 · Launch polish
- [ ] T-P01 Self-host Familjen Grotesk (`@fontsource`, 400/500/600/700)
- [ ] T-P02 Meta description, OG/Twitter meta, favicon, `og:image`
- [ ] T-P03 `public/_headers` per PRD; dist test (no inline script, no `on*=`, host allowlist)
- [ ] T-P04 `CONTENT-REVIEW.md` generated from the source, with a test that it is current → Evan ticks it

## G6 · Deploy
- [ ] T-L01 `wrangler.jsonc`: assets `./dist`, no script, workers.dev and previews off; wrangler pinned; `wrangler dev` curl check of headers
- [ ] T-L02 After Evan has ticked every row of `CONTENT-REVIEW.md` (T-P04): Evan connects the repo in Workers Builds and attaches `internet.evanappel.me` (BLOCKED.md when ready)
- [ ] T-L03 Evan checks the live page by eye on a phone and a desktop
- [ ] T-L04 curl smoke test of the live domain; `*.workers.dev` closed; beacon injected
- [ ] T-L05 Update `project.toml` and README; refresh the domain atlas
- [ ] T-L06 Draft the evanappel.me card PR in enki; Evan merges
