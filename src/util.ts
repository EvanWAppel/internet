export const K = "#1c1533",
  Y = "#ffd23f",
  A = "#ffa12e",
  O = "#f4703a",
  N = "#c92743",
  P = "#741d59";
export const col = [Y, A, O, N, P, K] as const;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const sm = (v: number) => v * v * (3 - 2 * v);
export const R = (x: number, y: number, w: number, h: number, f: string, o = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
export const Q = (x: number, y: number, s: number, f: string, o = "") =>
  R(x - s / 2, y - s / 2, s, s, f, o);
export const T = (x: number, y: number, t: string | number, s = 14, o = "", f = "currentColor") =>
  `<text x="${x}" y="${y}" font-size="${s}" font-weight="600" fill="${f}" ${o}>${t}</text>`;
export const mid = 'text-anchor="middle"',
  endA = 'text-anchor="end"';
