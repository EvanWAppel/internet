import { $, box, loop, sized, still } from "../dom";
import { K, mid, mix, Q, T, Y } from "../util";

export function initLoss() {
  let lost = 3,
    elapsed = 0,
    width = 0;
  $("lose").innerHTML = [1, 2, 3, 4, 5, 6]
    .map((i) => `<button data-i="${i}" aria-label="Lose packet ${i}"><span>${i}</span></button>`)
    .join("");
  const updateButtons = () =>
    [...$("lose").querySelectorAll("button")].forEach((b) => {
      b.classList.toggle("o", Number(b.dataset.i) !== lost);
      b.setAttribute("aria-pressed", String(Number(b.dataset.i) === lost));
    });
  $("lose").onclick = (e) => {
    if (!(e.target instanceof Element)) return;
    const b = e.target.closest("button");
    if (b) {
      lost = Number(b.dataset.i);
      elapsed = still ? 11 : 0;
      updateButtons();
      draw();
    }
  };
  const draw = () => {
    if (!width) return;
    const narrow = width < 700,
      z = narrow ? 30 : 60,
      slot = narrow ? 34 : 64,
      rowHeight = narrow ? 150 : 200,
      x0 = z / 2,
      sx = width - 6 * slot + slot / 2,
      xe = width - z / 2,
      gap = 0.55,
      fly = 2.4,
      resend = lost * gap + fly + 2.2,
      arrival = resend + fly;
    let s = "";
    ["TCP", "UDP"].forEach((_, k) => {
      const tcp = !k,
        y = k * rowHeight,
        Z = y + 26 + z / 2 + 6,
        S = Z + z / 2 + slot / 2 + 14,
        packet = (x: number, yy: number, i: number, f: string, c: string = K, o = "") =>
          `<g ${o}>${Q(x, yy, z, f)}${T(x, yy + z * 0.17, i, z * 0.5, mid, c)}</g>`;
      s += `${T(0, y + 16, tcp ? "TCP sends it again" : "UDP carries on", narrow ? 16 : 20)}<path d="M0 ${Z}H${width}" stroke="${K}" stroke-width="2"/>${T(0, S + 5, "Delivered to the app", narrow ? 13 : 17)}`;
      for (let i = 1; i <= 6; i++) {
        const t = elapsed - i * gap,
          missing = i === lost;
        let arrived = t >= fly && !missing;
        if (t > 0 && t < fly && !(missing && t > fly * 0.5))
          s += packet(mix(x0, xe, t / fly), Z, i, Y);
        if (missing && t >= fly * 0.5 && t < fly * 0.5 + 1.4) {
          const v = (t - fly * 0.5) / 1.4,
            X = mix(x0, xe, 0.5);
          for (let a = 0; a < 16; a++) {
            const gx = (a % 4) - 1.5,
              gy = (a >> 2) - 1.5,
              k = 1 + v * 2.4;
            s += Q(X + ((gx * z) / 4) * k, Z + ((gy * z) / 4) * k, (z / 4) * (1 - v), Y);
          }
        }
        if (missing && tcp) {
          if (elapsed > resend && elapsed < arrival)
            s += packet(mix(x0, xe, (elapsed - resend) / fly), Z, i, "#fff");
          if (elapsed >= arrival) arrived = true;
        }
        const wait = tcp && arrived && i > lost && elapsed < arrival,
          X = sx + (i - 1) * slot,
          g = z - 3;
        s +=
          arrived && !wait
            ? packet(X, S, i, missing ? "#fff" : Y)
            : Q(X, S, g, "none", `stroke="${K}" stroke-width="2" ${wait ? "" : 'opacity=".35"'}`) +
              (wait ? T(X, S + z * 0.17, i, z * 0.5, mid, K) : "");
      }
    });
    box($("sTra"), width, rowHeight * 2);
    $("sTra").innerHTML = s;
    const m =
      elapsed < lost * gap + fly * 0.5
        ? "Six packets set off."
        : elapsed < resend
          ? `Packet ${lost} is gone.${lost < 6 ? " TCP holds the later ones back until it can fill the gap." : ""}`
          : elapsed < arrival
            ? `No confirmation came for ${lost}, so TCP sends it again.`
            : "TCP delivers everything, a little late. UDP is on time with a hole, which suits live calls and games.";
    if ($("oTra").textContent !== m) $("oTra").textContent = m;
  };
  sized($("sTra"), (w) => {
    if (w !== width) {
      width = w;
      draw();
    }
  });
  updateButtons();
  if (still) {
    elapsed = 11;
    draw();
  } else
    loop($("sTra"), (dt) => {
      elapsed += dt;
      if (elapsed > 14) elapsed = 0;
      draw();
    });
}
