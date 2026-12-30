import { $ } from "../dom";
import { A, clamp, col, K, mix, O, sm } from "../util";
import type { Position } from "./journey";

type Context = CanvasRenderingContext2D;
export type Ring = [name: string, detail: string, short: string];
function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  return ctx;
}
const q = 0.775; // each square is this share of the one around it; the spare height sits 4:1 above, as the "header"
const signalBits = [
  1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0,
];
const rect = (
  d: number,
  x: number,
  y: number,
  S: number,
  far: number,
): [number, number, number] => {
  if (d <= 0) {
    const s = S * q ** -d;
    return [x + (S - s) / 2, y + S - 0.2 * (S - s) - s, s];
  }
  const e = d ** 1.7,
    s = mix(S, far, e);
  return [x + (S - s) / 2, mix(y + S, y + S + far / 2, e) - s, s];
};
const font = (c: Context, s: number) => {
  c.font = `600 ${s}px "Familjen Grotesk","Helvetica Neue",Arial,sans-serif`;
  if ("letterSpacing" in c) c.letterSpacing = `${s > 30 ? -0.045 * s : -0.01 * s}px`;
};
// Draws the nested squares; info[i] = [name, detail, short detail]
const nest = (
  c: Context,
  w: number,
  x: number,
  y: number,
  S: number,
  far: number,
  info: Ring[],
  big: string,
  sub: string,
  textAlpha = 1,
) => {
  for (let i = Math.min(4, Math.floor(w) + 1); i >= 0; i--) {
    const d = i - w,
      [X, Z, s] = rect(d, x, y, S, far);
    c.fillStyle = col[i] as string;
    c.fillRect(X, Z, s, s);
    const alpha = clamp(1 - d * 3.2) * (i ? textAlpha : 1);
    if (alpha <= 0) continue;
    c.globalAlpha = alpha;
    c.fillStyle = i > 2 ? "#fff" : K;
    c.textBaseline = "middle";
    if (i) {
      const ring = info[i];
      if (!ring) throw new Error("Missing ring");
      const hz = 0.8 * (1 - q) * s,
        p = Math.max(9, s * 0.035),
        fontSize = clamp(hz * 0.36, 13, 30),
        my = Z + hz / 2 + 1;
      font(c, fontSize);
      c.textAlign = "left";
      c.fillText(ring[0], X + p, my);
      const nameWidth = c.measureText(ring[0]).width;
      const detailSize = clamp(hz * 0.2, 13, 17);
      font(c, detailSize);
      c.textAlign = "right";
      const t = [ring[1], ring[2]].find((t) => c.measureText(t).width < s - 2 * p - nameWidth - 14);
      if (t) c.fillText(t, X + s - p, my + (fontSize - detailSize) * 0.18);
      if (i === 4 && s * 0.045 > 19) {
        font(c, 13);
        c.textAlign = "left";
        c.fillText("Checksum", X + p, Z + s - s * 0.0225);
      }
    } else {
      const e = clamp(w),
        p = s * 0.07;
      if (e < 1) {
        c.globalAlpha = alpha * (1 - e);
        const f = s * 0.36;
        font(c, f);
        const m = c.measureText(big).width;
        if (m > s - 2 * p) font(c, f * ((s - 2 * p) / m));
        c.textAlign = "left";
        c.textBaseline = "alphabetic";
        c.fillText(big, X + p * 0.8, Z + s - p * 1.2);
        font(c, Math.max(13, s * 0.055));
        c.fillText(sub, X + p, Z + p * 1.7);
      }
      if (e > 0) {
        c.globalAlpha = alpha * e;
        const n = 8,
          g = s / n;
        for (let j = 0; j < n * n; j++) {
          const v = (j * 7919 + j * j * 31) % 11;
          if (v < 5) {
            c.fillStyle = v < 2 ? O : A;
            c.fillRect(X + (j % n) * g, Z + Math.floor(j / n) * g, g + 0.5, g + 0.5);
          }
        }
      }
    }
    c.globalAlpha = 1;
  }
};
export function createPainter() {
  const hero = $("hero"),
    cv = $("cv"),
    cx = context(cv),
    off = document.createElement("canvas"),
    ox = context(off);
  const measureHero = () => {
    const h = hero.getBoundingClientRect(),
      q = $("sq").getBoundingClientRect(),
      d = Math.min(2, devicePixelRatio || 1);
    cv.width = h.width * d;
    cv.height = h.height * d;
    off.height = Math.ceil(q.width * d);
    off.width = off.height;
    return {
      W: h.width,
      H: h.height,
      x: q.left - h.left,
      y: q.top - h.top,
      S: q.width,
      d,
      left: innerWidth > 860 ? q.left - h.left - 20 : 0,
    };
  };
  const paint = (
    G: ReturnType<typeof measureHero>,
    position: Position,
    info: Ring[],
    big: string,
    sub: string,
  ) => {
    const { W, H, x, y, S, d, left } = G,
      [c, , w, signal] = position;
    cx.setTransform(d, 0, 0, d, 0, 0);
    cx.fillStyle = col[clamp(Math.floor(w) + 2, 1, 5)] as string;
    cx.fillRect(0, 0, W, H);
    const far = 2.6 * Math.max(W, H);
    if (signal < 0.01) return nest(cx, w, x, y, S, far, info, big, sub);
    ox.setTransform(d, 0, 0, d, 0, 0);
    ox.clearRect(0, 0, S, S);
    nest(ox, 4, 0, 0, S, far, info, big, sub, clamp(1 - signal * 4));
    // cut the square into strips, one per bit, and let them ride as a wave
    const n = 30,
      e = sm(signal),
      stripWidth = S / n,
      a = left,
      b = W,
      pitch = (b - a) / n,
      roll = Math.floor(c * 34),
      amp = S * 0.17 * e,
      h = mix(S, S * 0.4, e);
    for (let i = 0; i < n; i++) {
      const v = signalBits[(((i - roll) % n) + n) % n],
        X = mix(x + i * stripWidth, a + i * pitch + (pitch - stripWidth * 0.9) / 2, e),
        stripY = y + (S - h) / 2 + (v ? -1 : 1) * amp;
      cx.drawImage(
        off,
        i * stripWidth * d,
        0,
        Math.max(1, stripWidth * d),
        S * d,
        X,
        stripY,
        stripWidth * mix(1.02, 0.9, e),
        h,
      );
    }
  };
  return { measureHero, paint };
}
