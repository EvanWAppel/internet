import { createHash } from "node:crypto";
import { JSDOM, VirtualConsole } from "jsdom";
import { type Layout, layout } from "./layout";

/**
 * One jsdom harness for both pages (the boot contract, PRD "Page oracle"). The page runs as
 * classic scripts in jsdom's own realm, and every stub goes in before any script runs.
 */
export interface PageOptions {
  html: string;
  width: number;
  height?: number;
  dpr?: number;
  reduced?: boolean;
  /** Whether the 2D context exposes `letterSpacing` (Safari and older Firefox don't). */
  letterSpacing?: boolean;
  /** Scales every measured width: >1 stands in for a wider fallback font. */
  glyphScale?: number;
  /** Ids reported on screen after boot. Default: every element the page observes. */
  visible?: string[];
}

export type Action =
  /** `ms` per frame, default 50 (the page clamps dt at 50 ms). */
  | { frames: number; ms?: number }
  | { click: string }
  | { input: string; value: string }
  /** Pointer down at the first point, then moves with the button held. Page coordinates. */
  | { drag: [number, number][] }
  /** A pointer move with no button held. Page coordinates. */
  | { hover: [number, number] }
  | { hide: string }
  | { show: string }
  | { resize: number };

type Call = (string | number | boolean | null)[];

/** Round to 9 significant digits, keeping -0, NaN and ±Infinity distinct (D-009). */
const q9 = (v: number): number | string => {
  if (Object.is(v, -0)) return "#-0";
  return Number.isFinite(v) ? Number(v.toPrecision(9)) : `#${v}`;
};
/** Text carries floats too (SVG markup, `font` and `letterSpacing` values); quantize them alike. */
const quantizeText = (s: string): string =>
  s.replace(/-?\d+(?:\.\d+(?:e[-+]?\d+)?|e[-+]?\d+)/g, (n) => String(q9(Number(n))));
const encodeLog = (log: unknown): string =>
  JSON.stringify(log, (_k, v) =>
    typeof v === "number" ? q9(v) : typeof v === "string" ? quantizeText(v) : v,
  );
const sha = (s: string): string => createHash("sha256").update(s).digest("hex");

// domState separates diagrams with newlines. A number never crosses one,
// so each unchanged line needs rounding only once per recording interval.
function encodeFrames(frames: [string][]): string {
  const rounded = new Map<string, string>();
  const line = (s: string) => {
    const hit = rounded.get(s);
    if (hit !== undefined) return hit;
    const value = quantizeText(s);
    rounded.set(s, value);
    return value;
  };
  return JSON.stringify(frames.map(([state]) => [state.split("\n").map(line).join("\n")]));
}

const FONT_PX = /(\d+(?:\.\d+)?)px/;
/** The 2D methods a page may call; anything else reads as undefined, as in a browser. */
const METHODS = new Set([
  "arc",
  "beginPath",
  "clearRect",
  "clip",
  "closePath",
  "drawImage",
  "ellipse",
  "fill",
  "fillRect",
  "fillText",
  "getImageData",
  "lineTo",
  "measureText",
  "moveTo",
  "putImageData",
  "rect",
  "resetTransform",
  "restore",
  "rotate",
  "roundRect",
  "save",
  "scale",
  "setLineDash",
  "setTransform",
  "stroke",
  "strokeRect",
  "strokeText",
  "transform",
  "translate",
]);
const glyphEm = (ch: string): number =>
  /[ ./,:'ijlrtfI1]/.test(ch)
    ? 0.3
    : /[MWmw]/.test(ch)
      ? 0.82
      : /[OQGCDK]/.test(ch)
        ? 0.72
        : /[A-Z]/.test(ch)
          ? 0.62
          : /\d/.test(ch)
            ? 0.56
            : 0.52;

/** One canvas's drawing log: method calls and property sets, in order. */
class Recorder {
  log: Call[] = [];
  private props: Record<string, unknown> = {
    fillStyle: "#000000",
    globalAlpha: 1,
    font: "10px sans-serif",
    textAlign: "start",
    textBaseline: "alphabetic",
  };

  constructor(
    readonly canvas: HTMLCanvasElement,
    letterSpacing: boolean,
    private readonly glyphScale: number,
  ) {
    if (letterSpacing) this.props.letterSpacing = "0px";
  }

  context(names: Map<HTMLCanvasElement, string>): CanvasRenderingContext2D {
    const arg = (a: unknown) =>
      a && typeof a === "object" && names.has(a as HTMLCanvasElement)
        ? `canvas:${names.get(a as HTMLCanvasElement)}`
        : (a as Call[number]);
    return new Proxy({} as CanvasRenderingContext2D, {
      has: (_t, key) => key === "canvas" || key in this.props || METHODS.has(String(key)),
      get: (_t, key: string) => {
        if (key === "canvas") return this.canvas;
        if (key in this.props) return this.props[key];
        if (key === "measureText") {
          return (s: string) => {
            this.log.push(["measureText", s]);
            // Deterministic and size-aware, so the page's fit-the-text fallbacks are reached:
            // a rough grotesque's advance widths in em, plus the letter spacing.
            const px = Number(FONT_PX.exec(String(this.props.font))?.[1] ?? 10);
            const ls = Number.parseFloat(String(this.props.letterSpacing ?? "0")) || 0;
            let em = 0;
            for (const ch of s) em += glyphEm(ch);
            return { width: em * px * this.glyphScale + [...s].length * ls };
          };
        }
        if (!METHODS.has(key)) return undefined;
        return (...args: unknown[]) => {
          this.log.push([key, ...args.map(arg)]);
        };
      },
      set: (_t, key: string, value: unknown) => {
        this.props[key] = value;
        this.log.push([`=${key}`, value as Call[number]]);
        return true;
      },
    });
  }
}

export interface PageRecord {
  label: string;
  text: Record<string, string | null>;
  attrs: Record<string, string | null>;
  svg: Record<string, string>;
  canvases: Record<string, { calls: number; hash: string }>;
}

const TEXT_IDS = ["dat", "cnt", "rttl", "oTra", "oNet", "oLin", "speed"] as const;
const SVG_IDS = ["prof", "bars", "sTra", "sNet", "sLin", "sPhy"] as const;

interface Observed {
  cb: (entries: unknown[], obs: unknown) => void;
  els: Element[];
}

export class Page {
  readonly dom: JSDOM;
  private L: Layout;
  private raf: FrameRequestCallback[] = [];
  private now = 0;
  private readonly resizers: Observed[] = [];
  private readonly watchers: Observed[] = [];
  private readonly recorders = new Map<HTMLCanvasElement, Recorder>();
  private readonly names = new Map<HTMLCanvasElement, string>();
  /** Uncaught script errors; jsdom would otherwise only print them. */
  readonly errors: string[] = [];
  /** Full logs since the last record, for lockstep diffs against another page. */
  lastLogs: Record<string, Call[]> = {};
  /** The DOM state (SVG markup and text) after every frame since the last record. */
  private frameLog: [string][] = [];

  private constructor(private readonly o: PageOptions) {
    this.L = layout(o.width, o.height);
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("jsdomError", (e) => this.errors.push(e.stack ?? e.message));
    this.dom = new JSDOM(o.html, {
      virtualConsole,
      url: "http://localhost/",
      runScripts: "dangerously",
      pretendToBeVisual: false,
      beforeParse: (w) => this.stub(w as unknown as Window & typeof globalThis),
    });
  }

  /**
   * Boot and settle the way a browser would after parsing: fonts resolve, every
   * ResizeObserver delivers its first batch, then every IntersectionObserver reports.
   */
  static async boot(o: PageOptions): Promise<Page> {
    const page = new Page(o);
    await page.settle();
    for (const r of page.resizers)
      r.cb(
        r.els.map((target) => ({ target })),
        {},
      );
    const vis = o.visible ? new Set(o.visible) : null;
    for (const w of page.watchers)
      w.cb(
        w.els.map((target) => ({ target, isIntersecting: !vis || vis.has(target.id) })),
        {},
      );
    return page;
  }

  get window(): Window & typeof globalThis {
    return this.dom.window as unknown as Window & typeof globalThis;
  }

  private settle(): Promise<void> {
    return new Promise((r) => setTimeout(r, 0));
  }

  private stub(w: Window & typeof globalThis): void {
    const page = this;
    const o = this.o;
    w.requestAnimationFrame = (cb: FrameRequestCallback) => {
      this.raf.push(cb);
      return this.raf.length;
    };
    Object.defineProperty(w.performance, "now", { value: () => this.now });
    Object.defineProperty(w, "innerWidth", { get: () => page.L.width });
    Object.defineProperty(w, "innerHeight", { get: () => page.L.height });
    Object.defineProperty(w, "devicePixelRatio", { get: () => o.dpr ?? 2 });
    const box = (el: Element) => page.L.boxes[(el as HTMLElement).id];
    Object.defineProperty(w.Element.prototype, "clientWidth", {
      get(this: Element) {
        return Math.round(box(this)?.width ?? 0);
      },
    });
    w.Element.prototype.getBoundingClientRect = function (this: Element) {
      const b = box(this) ?? { left: 0, top: 0, width: 0, height: 0 };
      return {
        ...b,
        x: b.left,
        y: b.top,
        right: b.left + b.width,
        bottom: b.top + b.height,
      } as DOMRect;
    };
    w.Element.prototype.setPointerCapture = () => {};
    const observer = (list: Observed[]) =>
      class {
        private entry: Observed;
        constructor(cb: Observed["cb"]) {
          this.entry = { cb, els: [] };
          list.push(this.entry);
        }
        observe(el: Element) {
          this.entry.els.push(el);
        }
        unobserve() {}
        disconnect() {}
      };
    w.ResizeObserver = observer(this.resizers) as unknown as typeof ResizeObserver;
    w.IntersectionObserver = observer(this.watchers) as unknown as typeof IntersectionObserver;
    // Fonts are always ready; the page redraws once they load.
    Object.defineProperty(w.document, "fonts", {
      value: { load: () => Promise.resolve([]) },
    });
    w.matchMedia = (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion: reduce") ? !!o.reduced : false,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList;
    const recorder = (c: HTMLCanvasElement): Recorder => {
      let r = page.recorders.get(c);
      if (!r) {
        r = new Recorder(c, o.letterSpacing ?? true, o.glyphScale ?? 1);
        page.recorders.set(c, r);
        const unnamed = [...page.names.values()].filter((n) => n.startsWith("off")).length;
        page.names.set(c, c.id || (unnamed ? `off${unnamed + 1}` : "off"));
      }
      return r;
    };
    w.HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
      return recorder(this).context(page.names) as never;
    } as never;
    // Setting width or height clears a real canvas; log the writes so the goldens see them.
    for (const prop of ["width", "height"] as const) {
      const desc = Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype, prop);
      if (!desc?.set || !desc.get) throw new Error(`jsdom canvas has no ${prop} accessor`);
      const { get, set } = desc;
      Object.defineProperty(w.HTMLCanvasElement.prototype, prop, {
        get,
        set(this: HTMLCanvasElement, v: number) {
          recorder(this).log.push([`=canvas.${prop}`, v]);
          set.call(this, v);
        },
        configurable: true,
      });
    }
  }

  private el(sel: string): Element {
    const el = this.window.document.querySelector(sel);
    if (!el) throw new Error(`no element ${sel}`);
    return el;
  }

  private intersect(id: string, on: boolean): void {
    const el = this.el(`#${id}`);
    const w = this.watchers.find((x) => x.els.includes(el));
    if (!w) throw new Error(`#${id} is not observed for visibility`);
    w.cb([{ target: el, isIntersecting: on }], {});
  }

  async act(a: Action): Promise<void> {
    const w = this.window;
    if ("frames" in a) {
      for (let i = 0; i < a.frames; i++) {
        this.now += a.ms ?? 50;
        const queue = this.raf;
        this.raf = [];
        for (const cb of queue) cb(this.now);
        this.frameLog.push([this.domState()]);
      }
    } else if ("click" in a) {
      this.el(a.click).dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    } else if ("input" in a) {
      const el = this.el(a.input) as HTMLInputElement;
      el.value = a.value;
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
    } else if ("drag" in a) {
      const prof = this.el("#prof");
      a.drag.forEach(([clientX, clientY], i) => {
        const type = i ? "pointermove" : "pointerdown";
        prof.dispatchEvent(
          new w.PointerEvent(type, { clientX, clientY, buttons: 1, pointerId: 1, bubbles: true }),
        );
      });
    } else if ("hover" in a) {
      const [clientX, clientY] = a.hover;
      this.el("#prof").dispatchEvent(
        new w.PointerEvent("pointermove", {
          clientX,
          clientY,
          buttons: 0,
          pointerId: 1,
          bubbles: true,
        }),
      );
    } else if ("hide" in a) {
      this.intersect(a.hide, false);
    } else if ("show" in a) {
      this.intersect(a.show, true);
    } else {
      this.L = layout(a.resize, this.o.height);
      for (const r of this.resizers)
        r.cb(
          r.els.map((target) => ({ target })),
          {},
        );
    }
    await this.settle();
  }

  // A frame often changes only one of the six diagrams. Cache by element
  // so replacing a node with another of the same id cannot reuse its markup.
  private readonly diagrams = new WeakMap<
    Element,
    { observer: MutationObserver; markup?: string }
  >();

  private diagram(id: string): string {
    const el = this.window.document.getElementById(id);
    if (!el) return "undefined|undefined|undefined";
    let entry = this.diagrams.get(el);
    if (!entry) {
      const observer = new this.window.MutationObserver(() => {
        const cached = this.diagrams.get(el);
        if (cached) delete cached.markup;
      });
      observer.observe(el, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      });
      entry = { observer };
      this.diagrams.set(el, entry);
    }
    // act() can step several frames before the observer callback runs.
    if (entry.observer.takeRecords().length || entry.markup === undefined) {
      entry.markup = `${el.getAttribute("viewBox")}|${el.style.height}|${el.innerHTML}`;
    }
    return entry.markup;
  }

  /** Every SVG and output text, as one string. */
  private domState(): string {
    const d = this.window.document;
    const parts: string[] = [];
    for (const id of SVG_IDS) parts.push(this.diagram(id));
    for (const id of TEXT_IDS) parts.push(d.getElementById(id)?.textContent ?? "");
    return parts.join("\n");
  }

  record(label: string): PageRecord {
    const d = this.window.document;
    const byId = (id: string) => d.getElementById(id);
    const text = Object.fromEntries(TEXT_IDS.map((id) => [id, byId(id)?.textContent ?? null]));
    const caps = [...(byId("caps")?.children ?? [])];
    const scrub = byId("scrub");
    const attrs: PageRecord["attrs"] = {
      hero: byId("hero")?.className ?? null,
      caption: String(caps.findIndex((c) => c.className === "on")),
      play: byId("play")?.getAttribute("aria-label") ?? null,
      icon: byId("pi")?.getAttribute("d") ?? null,
      scrub: (scrub as HTMLInputElement | null)?.value ?? null,
      scrubText: scrub?.getAttribute("aria-valuetext") ?? null,
      scrubMax: (scrub as HTMLInputElement | null)?.max ?? null,
      cut: String((byId("cut") as HTMLButtonElement | null)?.disabled),
      lose: [...(byId("lose")?.children ?? [])]
        .map((b) => `${b.getAttribute("class")}:${b.getAttribute("aria-pressed")}`)
        .join(" "),
      txt: (byId("txt") as HTMLInputElement | null)?.value ?? null,
    };
    const svg: PageRecord["svg"] = {};
    for (const id of SVG_IDS) {
      svg[id] = sha(quantizeText(this.diagram(id)));
    }
    const canvases: PageRecord["canvases"] = {};
    this.lastLogs = {};
    // Sorted, so the order contexts were first created in doesn't matter.
    const order = [...this.recorders].sort(([a], [b]) =>
      (this.names.get(a) ?? "").localeCompare(this.names.get(b) ?? ""),
    );
    for (const [el, r] of order) {
      const name = this.names.get(el) ?? "?";
      canvases[name] = { calls: r.log.length, hash: sha(encodeLog(r.log)) };
      this.lastLogs[name] = r.log;
      r.log = [];
    }
    // Per-frame DOM states, hashed like a canvas log; empty when no frames ran.
    canvases.frames = { calls: this.frameLog.length, hash: sha(encodeFrames(this.frameLog)) };
    this.lastLogs.frames = this.frameLog;
    this.frameLog = [];
    return { label, text, attrs, svg, canvases };
  }

  /** Copy, links, built-once markup and accessibility labels, checked once per boot. */
  staticText(): Record<string, string | string[]> {
    const d = this.window.document;
    // Script and style text is code, not copy; the TS page inlines a different bundle.
    const body = d.body.cloneNode(true) as HTMLElement;
    for (const el of body.querySelectorAll("script, style")) el.remove();
    for (const id of SVG_IDS) body.querySelector(`#${id}`)?.replaceChildren();
    return {
      text: (body.textContent ?? "").replace(/\s+/g, " ").trim(),
      links: [...d.querySelectorAll("a")].map(
        (a) => `${a.textContent} -> ${a.getAttribute("href")}`,
      ),
      built: ["caps", "frame", "key", "osi", "lose", "devs"].map((id) =>
        sha(d.getElementById(id)?.innerHTML ?? ""),
      ),
      a11y: [
        `lang=${d.documentElement.lang}`,
        `title=${d.title}`,
        ...[...d.querySelectorAll("[role], [aria-label], [aria-live]")].map(
          (el) =>
            `${el.tagName.toLowerCase()}#${el.id} role=${el.getAttribute("role")} label=${el.getAttribute("aria-label")} live=${el.getAttribute("aria-live")}`,
        ),
      ],
    };
  }

  close(): void {
    this.window.close();
  }
}
