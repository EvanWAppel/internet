import { $, box, loop, sized, still } from "../dom";
import { K, mix, O, P, Q, R, sm, T, Y } from "../util";

type Point = [number, number];
export function initSwitch() {
  const devices = ["Phone", "TV", "Printer"],
    known = new Set<number>();
  let target = 0,
    elapsed = 0,
    width = 0,
    flood = true;
  $("devs").innerHTML =
    `${devices.map((d, i) => `<button data-i="${i}"><span>${d}</span></button>`).join("")}<button class="o" id="forget"><span>Make it forget</span></button>`;
  const send = (i: number) => {
    target = i;
    flood = !known.has(i);
    elapsed = still ? 5 : 0;
    if (still) known.add(i);
    draw();
  };
  $("devs").onclick = (e) => {
    if (!(e.target instanceof Element)) return;
    const b = e.target.closest("[data-i]");
    if (b) send(Number(b.getAttribute("data-i")));
  };
  $("forget").onclick = () => {
    known.clear();
    elapsed = 9;
    draw();
    $("oLin").textContent = "The table is empty again. The next frame will go to every port.";
  };
  const draw = () => {
    if (!width) return;
    const n = width < 700,
      z = n ? 76 : 128,
      H = n ? 300 : 460,
      L: Point = [z / 2, H / 2],
      S: Point = [width * 0.48, H / 2],
      devicePosition = (i: number): Point => [width - z / 2, z / 2 + (i * (H - z)) / 2],
      f = n ? 16 : 24;
    let s = "";
    const link = (a: Point, b: Point, o: number) =>
      `<path d="M${a}L${b}" stroke="#fff" stroke-width="2" opacity="${o}"/>`;
    s += link(L, S, 1);
    devices.forEach((_, i) => {
      s += link(S, devicePosition(i), known.has(i) ? 1 : 0.4);
    });
    const frame = (a: Point, b: Point, u: number, c: string) =>
      Q(mix(a[0], b[0], sm(u)), mix(a[1], b[1], sm(u)), n ? 24 : 38, c);
    if (elapsed < 1) s += frame(L, S, elapsed, Y);
    else if (elapsed < 2)
      devices.forEach((_, i) => {
        if (flood || i === target) s += frame(S, devicePosition(i), elapsed - 1, Y);
      });
    else if (flood && elapsed > 2.6 && elapsed < 3.6)
      s += frame(devicePosition(target), S, elapsed - 2.6, O);
    else if (flood && elapsed >= 3.6 && elapsed < 4.6) s += frame(S, L, elapsed - 3.6, O);
    if (flood && elapsed >= 3.6 && elapsed < 9) known.add(target);
    const node = ([x, y]: Point, t: string, c: string, k: string, o = "") =>
      `<g>${Q(x, y, z, c, o)}${T(x - z / 2 + (n ? 8 : 12), y + z / 2 - (n ? 10 : 14), t, f, "", k)}</g>`;
    s += node(L, "Laptop", "#fff", K) + node(S, "Switch", K, "#fff");
    [0, 1, 2].forEach((i) => {
      s += R(
        S[0] - z / 2 + (n ? 8 : 12) + i * (n ? 21 : 35),
        S[1] - z / 2 + (n ? 8 : 12),
        n ? 17 : 28,
        n ? 17 : 28,
        known.has(i) ? Y : "none",
        `stroke="${Y}" stroke-width="2"`,
      );
    });
    devices.forEach((d, i) => {
      const got = elapsed >= 2 && elapsed < 9 && (flood || i === target),
        hit = got && i === target;
      s += node(
        devicePosition(i),
        d,
        hit ? Y : P,
        hit ? K : "#fff",
        hit ? "" : 'stroke="#fff" stroke-width="2"',
      );
    });
    box($("sLin"), width, H);
    $("sLin").innerHTML = s;
    if (elapsed >= 9) return;
    const o =
      elapsed < 1
        ? "The laptop sends a frame to the switch."
        : flood
          ? elapsed < 2
            ? "Port unknown, so the switch copies the frame to every port."
            : elapsed < 3.6
              ? `Only the ${devices[target]} answers. The others ignore a frame that isn't theirs.`
              : `The reply taught the switch where the ${devices[target]} is. Send again to see the difference.`
          : `The switch knows the port, so only the ${devices[target]} gets it.`;
    if ($("oLin").textContent !== o) $("oLin").textContent = o;
  };
  sized($("sLin"), (w) => {
    if (w !== width) {
      width = w;
      draw();
    }
  });
  if (still) send(0);
  else
    loop($("sLin"), (dt) => {
      if (elapsed < 5) {
        elapsed += dt * 0.8;
        draw();
      }
    });
}
