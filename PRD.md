# PRD — internet

**Status:** drafted from the Requirements interview, 2026-12-25. **Target (proposed):** live at
`https://internet.evanappel.me` by Sunday 2026-12-27, like the sibling interactives.

## What it is

An animated explainer of the internet's five layers: application, transport, network, link and
physical. The hero follows one web request as nested colour squares that gain a ring at each
layer, break into bits on the wire, and unwrap at the server, in twelve captioned steps with
play, step and speed controls and a route line to drag. Below it, one section per layer, each
with an interactive demo: round trips (HTTP/2 vs HTTP/3), packet loss (TCP vs UDP), routing
(cut links, watch the shortest path move), switching (a switch learning ports) and bits (type
letters, see them as voltage, light and radio). It ends with a to-scale Ethernet frame and an
OSI comparison.

The page already exists as a claude.ai artifact ("How the internet's layers work"), imported
unchanged as `legacy/index.html`: one 38 KB file with markup, CSS and one inline script.
This project rebuilds it as a TypeScript codebase without changing what a reader sees.

## Starting point

- `legacy/index.html`, sha256 `2b4864ce…3c38`, from artifact `QGjbxH2cmK5pWr4VDgersg`
  (version `1798230874-a5fe`).
- Fully static. No storage, no `fetch`, no `window.claude`, no `Math.random`: the only
  pseudo-randomness is a fixed hash, so every frame is a pure function of time, size and input.
- External requests: Google Fonts (Familjen Grotesk) only. Outbound links: seven RFCs on
  `www.rfc-editor.org`.
- Browser APIs used: canvas 2D (with an offscreen canvas, `drawImage`, `measureText`,
  `letterSpacing`), `requestAnimationFrame`, `IntersectionObserver`, `ResizeObserver`,
  `matchMedia('(prefers-reduced-motion: reduce)')`, pointer capture, `document.fonts.load`,
  `TextEncoder`, `Array.prototype.findLastIndex`.

## Goals

1. **Faithful port** (D-001). Same copy, colours, layout, breakpoints (860 / 700 / 600 /
   520 px), light and dark, reduced motion, animations, controls and demo behaviour.
2. **Proof of faithfulness** (D-002). The legacy page is the oracle. A jsdom harness boots
   legacy and the TS build under identical stubs and records canvas calls, SVG markup and
   visible text. The TS build must reproduce them.
3. **Real unit tests.** Journey timing and interpolation, route shortest-path, bit encoding
   and the SVG helpers live in pure modules tested without a browser.
4. **Content review gate** (D-006). `CONTENT-REVIEW.md` lists every factual claim and link.
   Evan ticks rows before the custom domain goes on. The agent produces the list and does
   not judge it.
5. **Shipped** (D-003). Cloudflare Workers static assets at `internet.evanappel.me`, HTTPS,
   security headers, social previews and cookieless analytics. A card on evanappel.me follows.

## Non-goals (v1)

- New copy, demos or design. Bugs the port finds are fixed only with a confirmed DECISIONS
  entry and a unit test, and are kept out of the goldens (D-005).
- Making the model more realistic (more layers, real TCP congestion, real BGP).
- A UI framework, routing, persistence, accounts or server code.

## Users

Curious general readers arriving from a shared link, on phones as often as desktops.

## Functional requirements (carried over unchanged)

| Area | Behaviour |
|---|---|
| Hero journey | 12 steps, each a path of waypoints `[station, layer, rings, signal]`; total time from per-step `dur`; captions cross-fade; "N of 12" counter |
| Hero canvas | Nested squares with ring labels (TLS, Transport, Network, Link) whose detail text changes per hop (ports, NAT addresses, TTL, next machine); core shows `GET /` or `200 OK`; bits break into 30 strips riding a wave; background colour follows depth; `dk` class flips ink |
| Hero controls | Prev / Play-Pause-Replay / Next (prev/next while paused also starts playback, unless reduced motion), speed 1× → 2× → ½×, hidden range scrubber with `aria-valuetext`, drag on the route line (pointer capture) |
| Route line | SVG: five layer rows, four stations, the up/down path, a marker (with a 4-dot trail on the way back); labels shorten under 520 px |
| Application | RTT slider 5–300 ms; two stacked bars (HTTP/2 over TCP, HTTP/3 over QUIC) with totals |
| Transport | Choose packet 1–6 to lose; TCP resends and holds later packets, UDP leaves a hole; looping animation; narration line |
| Network | Seven routers, eleven weighted links; Dijkstra shortest path; tap a link to cut/restore, "Cut the route", "Repair all"; packets animate along the route |
| Link | Send to Phone / TV / Printer; switch floods unknown ports, learns from the reply; "Make it forget" |
| Physical | Input (max 3 chars) → its first 4 UTF-8 bytes as bits (can split a multibyte character; empty input shows a space) as voltage, light and radio; a moving highlight |
| Reference | To-scale 1,518-byte frame, header key, OSI 7-vs-5 table |
| Motion | Each animation runs only while on screen (`IntersectionObserver`); reduced motion starts paused at step 4 and shows end states |
| Accessibility | Canvas/SVG `aria-label`s, `aria-live` outputs, `aria-pressed` loss buttons, 48 px controls, focus rings |

## Changes from the artifact (chosen in the interview, D-004)

- Drop the `claude:search` meta; add a normal meta description.
- Self-host Familjen Grotesk (400/500/600/700) with `@fontsource`, replacing Google Fonts.
- Add Open Graph and Twitter meta, an `og:image` and a favicon.
- Cloudflare Web Analytics by zone injection on the custom domain; no snippet in the page.
- **Inline styles stay** (D-007): the markup's `style=` attributes and the `style=` strings the
  script writes are part of the parity baseline, so the CSP allows `'unsafe-inline'` for
  styles only. Scripts stay self-only.

## Technical approach

- **Stack:** Vite + vanilla strict TypeScript, pnpm, Vitest (jsdom), Biome, `tsc --noEmit`,
  prek. Versions match traffic-jam. Node pinned in `.node-version` and `engines`; `tsconfig`
  targets ES2023 (for `findLastIndex`) so `**` is never downleveled.
- **Layout (proposed):**
  - `legacy/index.html`: frozen oracle, never edited.
  - `index.html`: markup only, one module script.
  - `src/styles.css`: the original CSS verbatim, minus the font `<link>`.
  - `src/util.ts`: `clamp`, `mix`, `sm`, colours, the `R`/`Q`/`T` SVG string helpers.
  - `src/dom.ts`: `loop`, `sized`, `box`.
  - `src/hero/journey.ts`: the steps table, timing and `at()` (pure).
  - `src/hero/paint.ts`: `rect`, `nest`, `paint` (canvas).
  - `src/hero/route.ts`: the route line SVG.
  - `src/hero/index.ts`: controls, scrubber, drag, frame loop.
  - `src/demos/{rtt,loss,routing,switch,bits}.ts`: one per layer; routing's `find()` and
    bits' `bitsOf()` are pure.
  - `src/reference.ts`: frame, key, OSI table.
  - `src/main.ts`: boot.
- **Page oracle (G2).** One jsdom harness boots both pages under the same stubs, both as
  classic scripts in jsdom's realm (the TS build bundled to an IIFE and inlined, as
  traffic-jam). All stubs go in `beforeParse`:
  - manual `requestAnimationFrame` that passes the stubbed clock as the callback timestamp,
    and a steppable `performance.now`; frames step ≤ 50 ms, since `loop()` clamps `dt` there;
  - an `IntersectionObserver` that reports chosen elements visible, so each `loop()` can be
    driven on its own, and can hide then re-show one (checks the single-chain guard and the
    `last` reset);
  - `ResizeObserver`; `clientWidth` on `#bars`, `#sTra`, `#sNet`, `#sLin`, `#sPhy`, `#prof`;
    `getBoundingClientRect` on `#hero`, `#sq`, `#prof`; `innerWidth` and `devicePixelRatio`.
    The script branches on `innerWidth > 860` and separately on element widths (`< 700` in the
    route line and every demo, `< 520` for route labels), so the harness uses four regimes with
    element widths consistent with each viewport: desktop (>860, demos ≥700), 764–860 (no
    hero offset, `#prof` ≥700), tablet (`#prof` 520–699) and phone (<520). The 600 px rules are
    CSS-only and are left to the eyeball check. `ResizeObserver` delivers one batch per
    observer with all its entries, as browsers do, after boot and on resize (`heroRO` watches
    two); `sized()` also calls synchronously. `#sq` keeps its 300 px `min-width`;
  - `matchMedia` for reduced motion (it is read once at boot);
  - a recording 2D context for `#cv` and the offscreen canvas: method calls and property sets
    (`fillStyle`, `globalAlpha`, `font`, `letterSpacing`, `textAlign`, `textBaseline`), a
    deterministic `measureText` from a rough grotesque's per-glyph widths plus letter spacing,
    with a wide-font scenario (the fallback font, ×1.6) and a 320×480 one, so the scenarios hit every
    fallback (long, short and no ring detail; shrunk core text), with a coverage test that
    each branch is reached; canvas `width`/`height` writes. Run once with `letterSpacing` on
    the context and once without, since `'letterSpacing' in c` picks a branch;
  - `document.fonts.load` resolved, `setPointerCapture` no-op, `TextEncoder` from Node.

  Scenarios: element hidden then re-shown mid-animation; hero playback sampled across all 12 steps at 1×, 2× and ½×; prev/next while
  playing and paused; replay at the end; scrubber input; route-line drags; each of the three
  widths; reduced motion. RTT slider min/max/mid. Each lost packet 1–6 over a full loop. Cut
  each link, cut the route repeatedly until no route, repair. Send to each device twice, forget.
  Bits for empty, one, three and multibyte input. For each it records visible text, ARIA
  attributes, `innerHTML` of every SVG and the canvas trace.
- **Floats (D-009 pattern).** Proof is lockstep: TS vs legacy on the same machine, compared
  exactly. Committed golden files hash numbers rounded to 9 significant digits, so they pass
  across platforms (`**` can drift by an ulp between V8 builds).
- **Hosting:** Worker `internet` serving `dist/` as static assets, connected via Workers
  Builds; `main` deploys. `workers_dev: false`, `preview_urls: false`; Evan attaches
  `internet.evanappel.me` in the dashboard (D-008). If Workers Builds fails as it did on
  superfund, fall back to a manual `wrangler deploy` that Evan approves.
- **Headers:** `public/_headers`: CSP `default-src 'none'`; `script-src 'self'
  https://static.cloudflareinsights.com`; `style-src 'self' 'unsafe-inline'`; `font-src 'self'`;
  `img-src 'self'`; `connect-src 'self'`; `base-uri 'none'`; `form-action 'none'`;
  `frame-ancestors 'none'`; plus HSTS, nosniff, `Referrer-Policy`, `Permissions-Policy`, COOP,
  and immutable `/assets/*`. A test over `dist/` (not the harness bundle) checks no inline
  `<script>`, no `on*=` attributes, every host on the allowlist, and no `no-transform` cache
  header (it would silently switch off zone-injected analytics, traffic-jam D-011).
- **Who merges:** once Workers Builds is connected, every merge to `main` deploys, so Evan
  merges every PR; the agent never does.
- **CI:** GitHub Actions runs lint, typecheck, tests and build, and becomes a required check on
  `main` once the first code PR has run it.

## Check

- Page goldens green: text, ARIA, SVG and canvas traces match legacy in every scenario.
- Unit tests for the pure modules, written first as each is extracted.
- CSS parity: the built stylesheet keeps every legacy rule, including `light-dark()` and all
  breakpoints (unminified CSS if Vite's minifier rewrites them, as interior-design D-007).
- Site checks: links https on `www.rfc-editor.org`, CSP allowlist, no network calls in `src/`.
- Affected tests + lint + typecheck at each merge; the full suite before each merge to `main`.

## Review

A fresh-context adversarial subagent reviews every PR to `main`. High-severity findings go to
Evan to adjudicate; nothing is auto-actioned.

## Definition of done

- [ ] Goldens, unit tests, Biome and `tsc` green; prek installed; CI required on `main`.
- [ ] `CONTENT-REVIEW.md` ticked by Evan.
- [ ] `https://internet.evanappel.me` serves the build (curl: 200, title, headers, fonts and
      assets from self, beacon injected).
- [ ] Evan has looked at the live page on a phone and a desktop.
- [ ] `*.workers.dev` closed and recorded in `project.toml`.
- [ ] `project.toml`, README and the domain atlas updated; enki card PR opened.
