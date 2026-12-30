import { $, box, loop, sized, still } from "../dom";
import { K, mid, mix, N, O, Q, sm, T, Y } from "../util";
import { edges as E, find, type Router, routers, vertices as V } from "./find";

export function initRouting() {
  const dead = new Set<number>();
  let elapsed = 0,
    width = 0,
    route: Router[] = [];
  const nodeSize = () => (width < 700 ? 44 : 76),
    height = () => (width < 700 ? 300 : 460),
    nodeX = (n: Router) => nodeSize() / 2 + V[n][0] * (width - nodeSize()),
    nodeY = (n: Router) => nodeSize() / 2 + V[n][1] * (height() - nodeSize()),
    onRoute = (a: Router, b: Router) => {
      const i = route.indexOf(a),
        j = route.indexOf(b);
      return i >= 0 && j >= 0 && Math.abs(i - j) === 1;
    };
  const draw = () => {
    const f = find(dead),
      z = nodeSize(),
      fontSize = width < 700 ? 16 : 22;
    route = f.r;
    elapsed = 0;
    let s = "";
    E.forEach(([a, b, c], i) => {
      const x1 = nodeX(a),
        y1 = nodeY(a),
        x2 = nodeX(b),
        y2 = nodeY(b),
        X = (x1 + x2) / 2,
        Z = (y1 + y2) / 2,
        k = dead.has(i),
        o = onRoute(a, b);
      s += `<g data-e="${i}" style="cursor:pointer"><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${N}" stroke-width="34"/>${k ? `<path d="M${x1} ${y1}L${mix(x1, x2, 0.36)} ${mix(y1, y2, 0.36)}M${mix(x1, x2, 0.64)} ${mix(y1, y2, 0.64)}L${x2} ${y2}" stroke="#fff" stroke-width="2" opacity=".5"/>` : `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${o ? Y : "#fff"}" stroke-width="${o ? (width < 700 ? 8 : 12) : 2}"/>`}${Q(X, Z, fontSize * 1.7, o && !k ? Y : N)}${T(X, Z + fontSize * 0.33, k ? "cut" : c, fontSize, mid, o && !k ? K : "#fff")}</g>`;
    });
    s += '<g id="np" pointer-events="none"></g>';
    for (const n of routers) {
      const e = n.length > 1;
      s += `<g pointer-events="none">${Q(nodeX(n), nodeY(n), z, e ? "#fff" : K)}${T(nodeX(n), nodeY(n) + z * 0.13, n, e ? z * 0.34 : z * 0.42, mid, e ? K : "#fff")}</g>`;
    }
    box($("sNet"), width, height());
    $("sNet").innerHTML = s;
    $("oNet").textContent = route.length
      ? `${route.join(" → ")}. Total cost ${f.c}.${dead.size ? " The packets went around the damage." : ""}`
      : "No route left. Routers drop the packets until a link is repaired.";
    $("cut").disabled = !route.length;
  };
  const toggle = (i: number) => {
    dead.has(i) ? dead.delete(i) : dead.add(i);
    draw();
  };
  $("sNet").onclick = (e) => {
    if (!(e.target instanceof Element)) return;
    const g = e.target.closest("[data-e]");
    if (g) toggle(Number(g.getAttribute("data-e")));
  };
  $("cut").onclick = () => {
    const c = E.flatMap(([a, b], i) => (onRoute(a, b) ? [i] : []));
    const middle = c[Math.floor(c.length / 2)];
    if (middle !== undefined) toggle(middle);
  };
  $("fix").onclick = () => {
    dead.clear();
    draw();
  };
  sized($("sNet"), (w) => {
    if (w !== width) {
      width = w;
      draw();
    }
  });
  if (!still)
    loop($("sNet"), (dt) => {
      elapsed += dt * 0.8;
      const g = $("np"),
        n = route.length - 1,
        z = nodeSize() * 0.36;
      if (n < 1) {
        g.innerHTML = "";
        return;
      }
      let s = "";
      for (let j = 0; j < 4; j++) {
        const v = elapsed - j * 0.8;
        if (v < 0) continue;
        const h = v % Math.max(n, 3.2);
        if (h >= n) continue;
        const i = Math.floor(h),
          a = route[i],
          b = route[i + 1],
          u = sm(h - i);
        if (!a || !b) throw new Error("Missing hop");
        s += Q(
          mix(nodeX(a), nodeX(b), u),
          mix(nodeY(a), nodeY(b), u),
          z,
          O,
          `stroke="${K}" stroke-width="3"`,
        );
      }
      g.innerHTML = s;
    });
}
