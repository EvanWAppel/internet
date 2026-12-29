# DECISIONS — the Ledger

The durable *why*. One entry per decision with a **real trade-off** — what was chosen, what was rejected, and why. Append-only; newest at the bottom. The agent drafts the entry; the human confirms it.

> Entries D-001 to D-010 come from the 2026-12-25 interview. Drafted by the agent; awaiting
> Evan's confirmation. Where a sibling's ledger already argued a choice, the entry cites it.

## D-001 · 2026-12-25 · Rebuild in TypeScript, not ship the artifact as-is *(drafted — awaiting Evan)*
**Chose:** a faithful rewrite to Vite + vanilla strict TypeScript with pnpm, Vitest, Biome, `tsc` and prek.
**Rejected:** shipping `legacy/index.html` with light hardening (reactor-sim v1); npm + ESLint (interior-design); a framework (the page is canvas and string-built SVG).
**Why:** Evan chose the parity-proven port, and pnpm + Biome matches the majority of the siblings (federal-budget, traffic-jam, superfund, consumer-credit). Overrides the portfolio's uv/pytest/ruff/ty defaults for this repo only.

## D-002 · 2026-12-25 · Golden master: page traces under jsdom *(drafted — awaiting Evan)*
**Chose:** keep the artifact frozen as `legacy/index.html` and boot it and the TS build under the same jsdom stubs, recording visible text, ARIA, SVG markup and canvas calls. The TS build must match.
**Rejected:** hand-written expectations only; a real-browser screenshot diff (slow, needs a browser in CI, and flaky on fonts).
**Why:** every frame is a pure function of time, size and input (no `Math.random`), so a stepped clock and stubbed layout make the page reproducible. Cost: a large stub surface (IntersectionObserver, ResizeObserver, a recording 2D context with an offscreen canvas) and no real layout; Evan's eyeball check covers that.

## D-003 · 2026-12-25 · Cloudflare Workers static assets via Workers Builds *(drafted — awaiting Evan)*
**Chose:** a Worker serving `dist/` as static assets, Git-connected, `main` deploys. Same as traffic-jam D-003.
**Rejected:** Vercel (DNS for evanappel.me is on Cloudflare); Cloudflare Pages (new Git imports go to Workers).
**Why:** one vendor, no stored token. Trade-off: merging to `main` is deploying, so the merge is the approval gate and CI must be required.

## D-004 · 2026-12-25 · v1 departures from the artifact *(drafted — awaiting Evan)*
**Chose:** drop the `claude:search` meta; self-host Familjen Grotesk; add a meta description, OG/Twitter meta, `og:image` and favicon; Cloudflare Web Analytics by zone injection.
**Rejected:** a byte-faithful port.
**Why:** the meta served only the artifact runtime; self-hosting removes the only third-party request; social previews matter for a page that travels by link.

## D-005 · 2026-12-25 · Bugs the port finds: fix, log, exclude from the oracle *(drafted — awaiting Evan)*
**Chose:** each fix gets a DECISIONS entry Evan confirms and its own unit test, and is kept out of the goldens. No other changes to behaviour, copy or design.
**Rejected:** bug-for-bug faithfulness with fixes deferred.
**Why:** same rule as traffic-jam D-005 and federal-budget D-008.

## D-006 · 2026-12-25 · Content review via CONTENT-REVIEW.md *(drafted — awaiting Evan)*
**Chose:** a generated checklist of every factual claim (speeds, distances, byte counts, header sizes, port numbers, protocol facts) and every outbound link, which Evan ticks before the custom domain goes on.
**Rejected:** an automated link check only.
**Why:** an explainer is only as good as its facts, and the agent doesn't judge them (interior-design D-006). The list lives in git and regenerates when the source changes.

## D-007 · 2026-12-25 · Allow inline styles in the CSP *(drafted — awaiting Evan)*
**Chose:** `style-src 'self' 'unsafe-inline'`; scripts stay `'self'` plus the analytics beacon.
**Rejected:** a strict CSP that moves every `style=` into classes or CSSOM writes (traffic-jam D-006, consumer-credit).
**Why:** the page has inline styles in its markup (section colour variables) and writes many more from script (bar widths, frame segments, OSI rows). Keeping them makes markup parity direct to prove. The risk is small: the page renders no user-supplied HTML, and the one text input feeds only bit patterns. Same trade as interior-design.

## D-008 · 2026-12-25 · One public address, domain attached in the dashboard *(drafted — awaiting Evan)*
**Chose:** `workers_dev: false`, `preview_urls: false`; Evan attaches `internet.evanappel.me` in the dashboard.
**Rejected:** keeping workers.dev and PR previews (interior-design, reactor-sim); declaring the domain in `routes` (production deploys then need zone DNS rights on the build token).
**Why:** matches traffic-jam D-012 and federal-budget D-011; analytics see all traffic. Cost: no per-PR preview link, so Evan's visual check happens on the live domain right after the deploy merge.

## D-009 · 2026-12-25 · Exact lockstep, quantized golden files *(drafted — awaiting Evan)*
**Chose:** prove faithfulness by running TS and legacy side by side on the same machine and comparing exactly; committed golden files hash numbers rounded to 9 significant digits.
**Rejected:** exact committed goldens.
**Why:** the hero uses `**` (`q**-d`, `d**1.7`), which drifted by 1 ulp between macOS arm64 and ubuntu x64 on traffic-jam (its D-009). Exact hashes can't be portable.

## D-010 · 2026-12-25 · Linear groups, one PR each *(drafted — awaiting Evan)*
**Chose:** G0–G6 in order, one branch and PR per group, a fresh-context review before each merge.
**Rejected:** fanning out the five demos to worktree subagents.
**Why:** the demos are independent, but they share `src/util.ts`, `src/dom.ts` and the one page golden, and each is small; parallel worktrees would mostly add merge work.

## D-011 · 2026-12-29 · Reuse unchanged diagram markup in the page harness *(drafted — awaiting Evan)*

The harness now serializes each diagram when it changes and rounds each distinct line once
per recording interval. A mutation observer invalidates the saved markup, including edits
to a child between two frames in the same clock step. This adds bookkeeping, but serializing
all six diagrams on every frame made the text-fitting test exceed 60 seconds under load.
The timeout, frame count, exact logs and committed goldens stay the same.
