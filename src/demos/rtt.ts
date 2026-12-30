import { $, sized } from "../dom";
import { A, K, O, Y } from "../util";
export function initRtt() {
  const bars = () => {
    const r = +$("rtt").value,
      W = $("bars").clientWidth;
    $("rttl").textContent = `One round trip: ${r} ms`;
    const rows: [string, [string, number, string][]][] = [
      [
        "HTTP/2 over TCP",
        [
          ["DNS", 20, "#fff"],
          ["TCP", r, O],
          ["TLS", r, A],
          ["Page", r, K],
        ],
      ],
      [
        "HTTP/3 over QUIC, which connects and encrypts in one trip",
        [
          ["DNS", 20, "#fff"],
          ["QUIC", r, O],
          ["Page", r, K],
        ],
      ],
    ];
    $("bars").innerHTML = `${rows
      .map(([n, p]) => {
        const t = p.reduce((a, b) => a + b[1], 0);
        return `<div class="rt"><b>${n}</b><span class="big">${t}<small>ms</small></span><div class="bar">${p.map(([l, v, c]) => `<i style="width:${(v / 920) * 100}%;background:${c};color:${c === K ? Y : K}">${(v / 920) * W > 45 ? l : ""}</i>`).join("")}</div></div>`;
      })
      .join(
        "",
      )}<p>White is a 20 ms DNS lookup to a nearby resolver. Assumes TLS 1.3 and an instant server.</p>`;
  };
  $("rtt").oninput = bars;
  sized($("bars"), bars);
}
