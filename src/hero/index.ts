import { $, loop, still } from "../dom";
import { clamp, sm } from "../util";
import { at, type Position, steps, total } from "./journey";
import { createPainter, type Ring } from "./paint";
import { routeLine } from "./route";

function step(index: number) {
  const current = steps[index];
  if (!current) throw new Error(`Unknown step ${index}`);
  return current;
}
export function initHero() {
  const hero = $("hero"),
    scrub = $("scrub");
  const { paint, measureHero } = createPainter();
  let geometry: ReturnType<typeof measureHero> | undefined;
  let line = routeLine(0);
  scrub.max = String(total);
  $("caps").innerHTML = steps.map((s) => `<div><h2>${s.name}</h2><p>${s.text}</p></div>`).join("");
  let time = 0,
    playing = !still,
    rate = 1,
    shown = -1;
  const now = (): [number, number, Position] => {
    const i = steps.findLastIndex((s) => time >= s.t0),
      s = step(i),
      u = clamp((time - s.t0) / s.move);
    return [i, u, at(s, i === 11 ? u : sm(u))];
  };
  const draw = () => {
    if (!geometry) return;
    const [i, u, position] = now(),
      last = i === 11,
      [c, , w, , progress] = position;
    let hop: number, linkIndex: number;
    if (last) {
      hop = progress >= 12.5 ? 2 : progress >= 7.5 ? 1 : 0;
      linkIndex = 2 - hop;
    } else {
      hop = i < 6 ? 0 : i === 6 ? +(w < 3.5) : i === 7 ? 1 + Number(c > 1.5 && w < 3.5) : 2;
      linkIndex = i < 7 ? 0 : i === 7 ? 1 : 2;
    }
    const machines = (
        [
          ["laptop", "home router"],
          ["home router", "ISP router"],
          ["ISP router", "server"],
        ] as const
      )[linkIndex],
      nat = last ? hop === 2 : hop === 0,
      me = nat ? "192.168.1.23" : "203.0.113.7",
      port = nat ? 51514 : 40112,
      server = "198.51.100.20",
      ttl = `TTL ${64 - hop}`;
    if (!machines) throw new Error("Unknown hop");
    const info: Ring[] = [
      ["", "", ""],
      ["TLS", "Encrypted", "Encrypted"],
      [
        "Transport",
        last ? `Port 443 to ${port}` : `Port ${port} to 443`,
        `Port ${last ? port : 443}`,
      ],
      ["Network", last ? `${server} to ${me}, ${ttl}` : `${me} to ${server}, ${ttl}`, ttl],
      [
        "Link",
        `To the ${last ? machines[0] : machines[1]}`,
        `To ${last ? machines[0] : machines[1]}`,
      ],
    ];
    paint(
      geometry,
      position,
      info,
      last ? "200 OK" : "GET /",
      last ? "HTTP response" : "HTTP request",
    );
    line.prof(position, i, u);
    hero.classList.toggle("dk", w > 1.45);
    const top = clamp(Math.round(w), 0, 4),
      ring = info[top];
    if (!ring) throw new Error("Missing ring");
    const dt =
      w < 0.5
        ? last
          ? "HTTP response: 200 OK"
          : "HTTP request: GET / from example.com"
        : `${ring[0]}: ${ring[1]}`;
    if ($("dat").textContent !== dt) $("dat").textContent = dt;
    if (i !== shown) {
      shown = i;
      [...$("caps").children].forEach((e, j) => {
        e.className = j === i ? "on" : "";
      });
      $("cnt").textContent = `${i + 1} of 12`;
    }
    scrub.value = String(time);
    scrub.setAttribute("aria-valuetext", `Step ${i + 1} of 12: ${step(i).name}`);
  };
  const label = () => {
    const e = time >= total;
    $("play").setAttribute("aria-label", playing ? "Pause" : e ? "Replay" : "Play");
    $("pi").setAttribute("d", playing ? "M2 1h5v16H2zM11 1h5v16h-5z" : "M2 0v18L17 9z");
  };
  const seek = (t: number) => {
    time = clamp(t, 0, total);
    label();
    draw();
  };
  const go = (d: number) => {
    const i = now()[0],
      n = clamp(i + d, 0, 11),
      t = d < 0 && playing && time - step(i).t0 > 1.5 ? step(i).t0 : step(n).t0;
    seek(t + (playing ? 0 : still ? step(n).move : 0.001));
    if (!playing && !still) {
      playing = true;
      label();
    }
  };
  $("play").onclick = () => {
    if (time >= total) time = 0;
    playing = !playing;
    label();
    draw();
  };
  $("next").onclick = () => go(1);
  $("prev").onclick = () => go(-1);
  $("speed").onclick = () => {
    rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
    const label = $("speed").firstChild;
    if (!label) throw new Error("Missing speed label");
    label.textContent = `${rate === 0.5 ? "½" : rate}×`;
  };
  scrub.oninput = () => {
    playing = false;
    seek(+scrub.value);
  };
  const spots: [number, number, number][] = [];
  for (const s of steps.slice(0, 11)) {
    for (let u = 0; u <= 1; u += 0.04) {
      const [station, layer] = at(s, sm(u));
      spots.push([s.t0 + u * s.move, station, layer]);
    }
  }
  const drag = (e: PointerEvent) => {
    const b = $("prof").getBoundingClientRect(),
      X = e.clientX - b.left,
      Z = e.clientY - b.top;
    let m = 1e9,
      t = 0;
    for (const [k, c, l] of spots) {
      const v = Math.hypot(line.px(c) - X, line.py(l) - Z);
      if (v < m - 0.5) {
        m = v;
        t = k;
      }
    }
    playing = false;
    seek(t);
  };
  $("prof").onpointerdown = (e) => {
    $("prof").setPointerCapture(e.pointerId);
    drag(e);
  };
  $("prof").onpointermove = (e) => {
    if (e.buttons) drag(e);
  };
  const heroRO = new ResizeObserver(() => {
    const width = $("prof").clientWidth;
    line = routeLine(width);
    const next = measureHero();
    geometry = width ? next : undefined;
    draw();
  });
  heroRO.observe(hero);
  heroRO.observe($("sq"));
  if (still) time = step(3).t0 + step(3).move;
  label();
  document.fonts
    ?.load('600 20px "Familjen Grotesk"')
    .then(draw, (error: unknown) => console.error(error));
  loop(hero, (dt) => {
    if (!playing) return;
    time += dt * rate;
    if (time >= total) {
      time = total;
      playing = false;
      label();
    }
    draw();
  });
}
