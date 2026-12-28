import { layout, REGIMES, type Regime } from "./layout";
import type { Action, PageOptions } from "./page";

export interface PageScenario {
  id: string;
  options: Omit<PageOptions, "html">;
  steps: Action[];
}

/** The hero journey lasts 98.75 s: 1,975 frames at the 50 ms dt clamp. */
const JOURNEY_FRAMES = 1975;
/** Frames between records during playback. */
const EVERY = 25;

const run = (frames: number, every = EVERY, ms?: number): Action[] => {
  const out: Action[] = [];
  for (let left = frames; left > 0; left -= every)
    out.push(ms ? { frames: Math.min(every, left), ms } : { frames: Math.min(every, left) });
  return out;
};
const repeat = (n: number, a: Action[]): Action[] => Array.from({ length: n }, () => a).flat();

/** Only the hero animates, so a scenario's canvas trace isn't swamped by the demos. */
const heroOnly = { visible: ["hero"] };
/** One demo animates; the hero stays off screen. */
const only = (id: string) => ({ visible: [id] });

/** A point on the route line, as a fraction of its box. */
const onRoute = (w: number, fx: number, fy: number): [number, number] => {
  const b = layout(w).boxes.prof;
  if (!b) throw new Error("no #prof box");
  return [b.left + fx * b.width, b.top + fy * b.height];
};

const journey = (r: Regime): PageScenario => ({
  id: `journey-${r}`,
  options: { width: REGIMES[r], ...heroOnly },
  // Past the end, so the finish (Replay) is recorded too.
  steps: run(JOURNEY_FRAMES + 50),
});

export const pageScenarios: PageScenario[] = [
  // Hero: the whole trip at every width regime.
  journey("desktop"),
  journey("mid"),
  journey("tablet"),
  journey("phone"),
  // A small, short screen: the hero square sits at its 300 px floor.
  {
    id: "journey-small",
    options: { width: 320, height: 480, ...heroOnly },
    steps: run(JOURNEY_FRAMES + 50),
  },
  // A wider font (the fallback, if the webfont fails): some ring details don't fit even in
  // their short form, which reaches the page's drop-the-detail branch.
  {
    id: "journey-wide-font",
    options: { width: 320, height: 480, glyphScale: 1.6, ...heroOnly },
    steps: run(JOURNEY_FRAMES + 50, 50),
  },
  {
    id: "journey-no-letterspacing",
    options: { width: REGIMES.desktop, letterSpacing: false, ...heroOnly },
    steps: run(600, 50),
  },
  {
    id: "journey-dpr1",
    options: { width: REGIMES.desktop, dpr: 1, ...heroOnly },
    steps: run(300, 50),
  },
  {
    id: "speed",
    options: { width: REGIMES.desktop, ...heroOnly },
    steps: [
      ...run(100),
      { click: "#speed" }, // 2×
      ...run(300),
      { click: "#speed" }, // ½×
      ...run(200),
      { click: "#speed" }, // back to 1×
      ...run(50),
    ],
  },
  {
    id: "controls",
    options: { width: REGIMES.desktop, ...heroOnly },
    steps: [
      ...run(50),
      { click: "#next" },
      { frames: 10 },
      { click: "#next" },
      { frames: 40 },
      { click: "#prev" }, // >1.5 s into the step: back to its start
      { frames: 24 },
      { click: "#prev" }, // 1.2 s into the step: still the previous step
      { frames: 5 },
      { click: "#prev" }, // early in the step: the previous one
      { frames: 5 },
      { click: "#play" }, // pause
      { frames: 20 },
      { click: "#next" }, // while paused: also starts playback
      { frames: 20 },
      { click: "#play" },
      { click: "#prev" },
      { frames: 20 },
      ...repeat(12, [{ click: "#next" }, { frames: 3 }]), // clamps at step 12
      ...run(900, 100), // to the end
      { click: "#play" }, // Replay from the start
      ...run(60),
    ],
  },
  {
    id: "scrub",
    options: { width: REGIMES.desktop, ...heroOnly },
    steps: [
      ...run(20),
      ...["0", "7.3", "33", "50.05", "71.2", "85", "98.75", "120"].flatMap((value) => [
        { input: "#scrub", value } as Action,
        { frames: 5 } as Action,
      ]),
      { click: "#play" }, // at the end: replay
      ...run(40),
    ],
  },
  ...(["desktop", "phone"] as const).map(
    (r): PageScenario => ({
      id: `drag-${r}`,
      options: { width: REGIMES[r], ...heroOnly },
      steps: [
        { frames: 10 },
        { drag: [onRoute(REGIMES[r], 0.1, 0.9)] },
        { drag: [onRoute(REGIMES[r], 0.3, 0.9), onRoute(REGIMES[r], 0.32, 0.5)] },
        { drag: [onRoute(REGIMES[r], 0.55, 0.7), onRoute(REGIMES[r], 0.7, 0.9)] },
        { drag: [onRoute(REGIMES[r], 0.99, 0.2)] },
        { hover: onRoute(REGIMES[r], 0.4, 0.5) }, // no button held: no seek
        { frames: 20 },
        { click: "#play" },
        ...run(60),
      ],
    }),
  ),
  {
    id: "resize",
    options: { width: REGIMES.desktop, ...heroOnly },
    steps: [
      ...run(100),
      { resize: REGIMES.phone },
      ...run(100),
      { resize: REGIMES.mid },
      ...run(50),
    ],
  },
  {
    id: "gating",
    options: { width: REGIMES.desktop, ...heroOnly },
    steps: [
      ...run(50),
      { hide: "hero" },
      { frames: 40 }, // off screen: time stands still
      { show: "hero" }, // resumes without a jump
      ...run(50),
      { show: "hero" }, // a repeat report must not start a second chain
      ...run(50),
      { hide: "sTra" },
      { show: "sTra" },
      ...run(60),
    ],
  },
  {
    id: "reduced",
    options: { width: REGIMES.desktop, reduced: true },
    steps: [
      { frames: 20 },
      { click: "#next" },
      { frames: 5 },
      { click: "#prev" },
      { click: "#prev" },
      { click: "#play" },
      ...run(100),
      { click: "#lose button[data-i='5']" },
      { click: "#devs [data-i='1']" },
      { input: "#txt", value: "Ok" },
      { frames: 20 },
    ],
  },
  // Application: round trips.
  {
    id: "rtt",
    options: { width: REGIMES.desktop, visible: [] },
    steps: ["5", "300", "155", "45", "35", "30"].map((value) => ({ input: "#rtt", value })),
  },
  {
    id: "rtt-phone",
    options: { width: REGIMES.phone, visible: [] },
    steps: ["5", "300"].map((value) => ({ input: "#rtt", value })),
  },
  // Transport: lose each packet over a full loop.
  ...(["desktop", "phone"] as const).map(
    (r): PageScenario => ({
      id: `loss-${r}`,
      options: { width: REGIMES[r], ...only("sTra") },
      steps: [1, 2, 3, 4, 5, 6].flatMap((i) => [
        { click: `#lose button[data-i='${i}']` } as Action,
        ...run(300, 20),
      ]),
    }),
  ),
  // Network: cut every link, cut the route until none is left, repair.
  ...(["desktop", "phone"] as const).map(
    (r): PageScenario => ({
      id: `routing-${r}`,
      options: { width: REGIMES[r], ...only("sNet") },
      steps: [
        ...run(60, 20),
        ...Array.from({ length: 11 }, (_, i): Action[] => [
          { click: `#sNet [data-e='${i}'] path` },
          { frames: 10 },
          { click: `#sNet [data-e='${i}'] path` }, // restore
        ]).flat(),
        ...repeat(6, [{ click: "#cut" }, ...run(90, 30)]),
        { click: "#cut" }, // disabled once no route is left
        { click: "#fix" },
        ...run(60, 20),
      ],
    }),
  ),
  // Link: a switch learning ports.
  ...(["desktop", "phone"] as const).map(
    (r): PageScenario => ({
      id: `switch-${r}`,
      options: { width: REGIMES[r], ...only("sLin") },
      steps: [
        ...run(140, 20),
        { click: "#devs [data-i='0']" },
        ...run(140, 20),
        { click: "#devs [data-i='0']" }, // known now: no flood
        ...run(140, 20),
        { click: "#devs [data-i='2']" },
        { frames: 30 },
        { click: "#devs [data-i='1']" }, // interrupts mid-flight
        ...run(140, 20),
        { click: "#forget" },
        { frames: 10 },
        { click: "#devs [data-i='1']" },
        ...run(140, 20),
      ],
    }),
  ),
  // Physical: bits on the wire.
  ...(["desktop", "phone"] as const).map(
    (r): PageScenario => ({
      id: `bits-${r}`,
      options: { width: REGIMES[r], ...only("sPhy") },
      steps: ["", "A", "abc", "é€", "😀", "zzz"].flatMap((value) => [
        { input: "#txt", value } as Action,
        ...run(40, 10),
      ]),
    }),
  ),
  // Everything on screen at once, as a reader who scrolls fast might see it.
  {
    id: "all-visible",
    options: { width: REGIMES.tablet },
    steps: run(400, 50),
  },
];
