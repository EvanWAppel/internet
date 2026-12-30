import { $, box, loop, sized, still } from "../dom";
import { clamp, mid, O, P, R, T, Y } from "../util";
import { bitsOf } from "./bitsOf";

export function initBits() {
  let elapsed = 0,
    width = 0;
  const draw = () => {
    if (!width) return;
    const b = bitsOf($("txt").value),
      n = b.length,
      bitWidth = width / n,
      h = still ? -1 : Math.floor(elapsed * 5) % n,
      narrow = width < 700,
      r = narrow ? 64 : 110,
      g = narrow ? 30 : 40,
      f = clamp(bitWidth * 0.55, 12, 40),
      copper = f + 22,
      fiber = copper + r + g,
      radio = fiber + r + g,
      H = radio + r + g,
      label = (y: number, t: string) => T(0, y + r + (narrow ? 20 : 26), t, narrow ? 14 : 18);
    let s = "",
      v = "",
      w = "";
    b.forEach((x, i) => {
      const X = i * bitWidth;
      if (i === h) s += R(X, 0, bitWidth, H - g + 4, P);
      s += T(X + bitWidth / 2, f * 0.85, x, f, mid, x ? Y : "#fff");
      if (i && i % 8 === 0) s += `<path d="M${X} 0V${H - g + 4}" stroke="#fff" opacity=".5"/>`;
      v += `${(i ? "V" : "M0 ") + (x ? copper + 4 : copper + r - 4)}H${X + bitWidth}`;
      if (x) s += R(X, fiber, bitWidth + 0.5, r, O);
      for (let j = 0; j <= 24; j++) {
        const u = j / 24;
        w += `${(i || j ? "L" : "M") + (X + u * bitWidth).toFixed(1)} ${(radio + r / 2 - (x ? 1 : -1) * (r / 2 - 6) * Math.sin(u * Math.PI * 2)).toFixed(1)}`;
      }
    });
    s += `<path d="${v}" fill="none" stroke="${Y}" stroke-width="${narrow ? 5 : 8}" stroke-linejoin="miter"/><path d="M0 ${fiber + r}H${width}" stroke="${O}" stroke-width="2"/><path d="${w}" fill="none" stroke="#ff5470" stroke-width="${narrow ? 4 : 7}" stroke-linejoin="round"/>`;
    s +=
      label(copper, "Copper: high or low voltage") +
      label(fiber, "Fiber: light on or off") +
      label(radio, "Radio: the wave flips");
    box($("sPhy"), width, H);
    $("sPhy").innerHTML = s;
  };
  $("txt").addEventListener("input", () => {
    elapsed = 0;
    draw();
  });
  sized($("sPhy"), (w) => {
    if (w !== width) {
      width = w;
      draw();
    }
  });
  if (!still)
    loop($("sPhy"), (dt) => {
      const a = Math.floor(elapsed * 5);
      elapsed += dt;
      if (Math.floor(elapsed * 5) !== a) draw();
    });
}
