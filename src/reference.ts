import { $ } from "./dom";
import { A, K, N, O, P, Y } from "./util";
export function initReference() {
  const F: [string, number, string][] = [
    ["Link", 18, P],
    ["Network", 20, N],
    ["Transport", 20, O],
    ["TLS", 22, A],
  ];
  $("frame").innerHTML =
    `${F.map(([, v, c]) => `<div style="flex:${v} 1 0;background:${c}"></div>`).join("")}<div style="flex:1438 1 0;background:${Y}"><span class="big">1,438</span><b style="margin-top:14px">bytes of your data, about 95%</b></div>`;
  $("key").innerHTML = F.map(([n, v, c]) => `<div style="--c:${c}"><b>${v}</b>${n}</div>`).join("");
  const os: [string, string, string, string, string[]][] = [
    [
      "Application",
      Y,
      K,
      "Messages, addressed by name or URL. Handled by apps and servers.",
      ["7 Application", "6 Presentation", "5 Session"],
    ],
    [
      "Transport",
      O,
      K,
      "Segments and datagrams, addressed by port. Handled by the operating system.",
      ["4 Transport"],
    ],
    ["Network", N, "#fff", "Packets, addressed by IP address. Handled by routers.", ["3 Network"]],
    [
      "Link",
      P,
      "#fff",
      "Frames, addressed by MAC address. Handled by switches and access points.",
      ["2 Data link"],
    ],
    [
      "Physical",
      K,
      "#fff",
      "Bits, with no address. Carried by cables and antennas.",
      ["1 Physical"],
    ],
  ];
  $("osi").innerHTML = os
    .map(
      ([n, c, f, t, o]) =>
        `<div class="l" style="--c:${c};--f:${f};grid-row:span ${o.length}"><b>${n}</b><span>${t}</span></div>${o.map((x) => `<div class="r ${f === K ? "d" : ""}" style="--c:${c}"><span>${x[0]}</span><span>${x.slice(2)}</span></div>`).join("")}`,
    )
    .join("");
}
