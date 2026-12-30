import { $, box } from "../dom";
import { endA, mid, mix, Q, T } from "../util";
import { at, type Position, steps } from "./journey";

const names = ["Your laptop", "Home router", "ISP router", "Web server"],
  levels = ["Application", "Transport", "Network", "Link", "Physical"];
const shortNames = ["Laptop", "Home", "ISP", "Server"] as const;
const turns: [number, number, number][] = [
  [0, 0, 0],
  [0, 4, 0],
  [1, 4, -1],
  [1, 2, -1],
  [1, 2, 1],
  [1, 4, 1],
  [2, 4, -1],
  [2, 2, -1],
  [2, 2, 1],
  [2, 4, 1],
  [3, 4, 0],
  [3, 0, 0],
];
export function routeLine(width: number) {
  const px = (c: number) =>
      mix(width < 700 ? 112 : width * 0.13, width < 700 ? width - 34 : width - 60, c / 3),
    rowHeight = () => (width < 700 ? 21 : 24),
    py = (l: number) => 30 + l * rowHeight();
  const prof = (position: Position, i: number, u: number) => {
    const n = width < 700,
      gap = n ? 5 : 9,
      back = i === 11,
      [c, l] = position,
      H = 30 + 4 * rowHeight() + 12;
    let s = "";
    levels.forEach((t, j) => {
      s += `<path d="M${n ? 82 : px(0) - 40} ${py(j)}H${width}" stroke="currentColor" opacity=".28"/>${T(0, py(j) + 5, t, n ? 13 : 15, Math.round(l) === j ? "" : 'opacity=".72"')}`;
    });
    names.forEach((t, j) => {
      s += T(
        j === 3 ? width : px(j),
        10,
        width < 520 ? (shortNames[j] ?? t) : t,
        n ? 13 : 15,
        (j === 3 ? endA : mid) + (Math.abs(c - j) < 0.3 ? "" : ' opacity=".72"'),
      );
    });
    // up and down strokes sit side by side so that they don't overprint
    const points = turns.map(([a, b, k]) => [px(a) + k * gap, py(b)]);
    const D = points.map((p, j) => (j ? "L" : "M") + p).join("");
    s += `<path d="${D}" fill="none" stroke="currentColor" stroke-width="2"/>`;
    // position along the drawn line
    const along = (c: number, l: number, phase: number): [number, number] => {
      const a = Math.floor(c + 1e-6),
        f = c - a;
      if (l > 3.99 && f > 0) {
        const x1 = px(a) + (a ? gap : 0),
          x2 = px(a + 1) - (a + 1 < 3 ? gap : 0);
        return [mix(x1, x2, f), py(4)];
      }
      const k = a % 3 ? phase : 0;
      return [px(a) + k * gap, py(l)];
    };
    const pos = (position: Position) => {
      const w = position[4],
        down = back
          ? [8, 9, 13, 14].some((z) => w >= z && w < z + 1) && w % 1 > 0
          : i === 7
            ? w < 2
            : i === 8;
      return along(
        position[0],
        position[1],
        back ? (down ? -1 : 1) : (i === 7 && w < 2) || i === 8 ? 1 : -1,
      );
    };
    const z = n ? 14 : 18,
      p = pos(position);
    const reply = steps[11];
    if (reply && back && u < 1 && u > 0)
      for (let j = 4; j; j--) {
        const a = pos(at(reply, Math.max(0, u - j * 0.022)));
        s += Q(...a, z * 0.6, "currentColor");
      }
    box($("prof"), width, H);
    $("prof").innerHTML = s + Q(...p, z, "currentColor");
  };
  return { px, py, prof };
}
