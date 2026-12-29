import { clamp, mix, sm } from "../util";

type Waypoint = [station: number, layer: number, rings: number, signal: number];
export type Position = [...Waypoint, progress: number];

const journey: [name: string, text: string, path: Waypoint[]][] = [
  [
    "Your browser writes a request",
    "You click a link. The browser composes a short HTTP message: please send me this page. It has already looked up the address and opened a connection.",
    [
      [0, 0, -1, 0],
      [0, 0, 0, 0],
    ],
  ],
  [
    "TLS seals it",
    "Before the message leaves the browser, TLS encrypts it. From here until the server, nobody handling it can read what you asked for.",
    [
      [0, 0, 0, 0],
      [0, 0, 1, 0],
    ],
  ],
  [
    "Transport adds a port and a number",
    "TCP notes where these bytes belong in the conversation, so losses can be spotted. Port 443 says which program on the server should get them.",
    [
      [0, 0, 1, 0],
      [0, 1, 2, 0],
    ],
  ],
  [
    "Network adds the destination",
    "IP writes on the sender and the final destination. It also sets the time to live to 64, the most routers this packet may pass through.",
    [
      [0, 1, 2, 0],
      [0, 2, 3, 0],
    ],
  ],
  [
    "Link names the next machine",
    "The Wi-Fi frame is addressed only to your home router, not to the website. A checksum goes on the end to catch damage.",
    [
      [0, 2, 3, 0],
      [0, 3, 4, 0],
    ],
  ],
  [
    "Physical breaks it into bits",
    "Every one and zero becomes a change in a radio wave. All those labels are now just a pattern in the air.",
    [
      [0, 3, 4, 0],
      [0, 4, 4, 1],
      [1, 4, 4, 1],
    ],
  ],
  [
    "Your router opens the outer ring",
    "It discards the Wi-Fi frame and reads the IP address. It also swaps your private address and port for its public ones (NAT), so the whole house can share one address.",
    [
      [1, 4, 4, 1],
      [1, 3, 4, 0],
      [1, 2, 3, 0],
    ],
  ],
  [
    "The next router does the same",
    "A new frame and a new cable, but the same packet inside. The provider's router lowers the time to live and picks the next hop. Real trips often repeat this 10 to 20 times.",
    [
      [1, 2, 3, 0],
      [1, 3, 4, 0],
      [1, 4, 4, 1],
      [2, 4, 4, 1],
      [2, 3, 4, 0],
      [2, 2, 3, 0],
    ],
  ],
  [
    "The last hop reaches the server",
    "Another fresh frame, addressed to the server this time. The routers never looked at your message.",
    [
      [2, 2, 3, 0],
      [2, 3, 4, 0],
      [2, 4, 4, 1],
      [3, 4, 4, 1],
    ],
  ],
  [
    "The server unwraps it",
    "Link confirms the frame is undamaged. Network confirms the address is its own. Transport puts the bytes in order and confirms they arrived.",
    [
      [3, 4, 4, 1],
      [3, 3, 4, 0],
      [3, 2, 3, 0],
      [3, 1, 2, 0],
    ],
  ],
  [
    "The server reads your request",
    "TLS unlocks it, and the web server sees exactly what your browser wrote. Neither program had to know about anything below.",
    [
      [3, 1, 2, 0],
      [3, 0, 1, 0],
      [3, 0, 0, 0],
    ],
  ],
  [
    "The page comes back the same way",
    "The reply is too big for one packet, so it is split into many. Each makes the trip on its own, and your laptop puts the page back together.",
    [
      [3, 0, 0, 0],
      [3, 0, 1, 0],
      [3, 1, 2, 0],
      [3, 2, 3, 0],
      [3, 3, 4, 0],
      [3, 4, 4, 1],
      [2, 4, 4, 1],
      [2, 3, 4, 0],
      [2, 2, 3, 0],
      [2, 3, 4, 0],
      [2, 4, 4, 1],
      [1, 4, 4, 1],
      [1, 3, 4, 0],
      [1, 2, 3, 0],
      [1, 3, 4, 0],
      [1, 4, 4, 1],
      [0, 4, 4, 1],
      [0, 3, 4, 0],
      [0, 2, 3, 0],
      [0, 1, 2, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 0],
      [0, 0, -1, 0],
    ],
  ],
];

function timeline() {
  let total = 0;
  const steps = journey.map(([name, text, path]) => {
    const seg = path.slice(1).map(([station, layer, rings], i) => {
      const previous = path[i];
      if (!previous) throw new Error("Missing start of segment");
      return (
        Math.abs(station - previous[0]) * 1.8 +
        Number(layer !== previous[1] || rings !== previous[2])
      );
    });
    const len = seg.reduce((a, b) => a + b, 0);
    const move = path.length > 20 ? len * 0.8 : Math.max(1.3, len * 1.05);
    const dur = Math.max(6.5, move + 3.5);
    const t0 = total;
    total += dur;
    return { name, text, path, seg, len, move, dur, t0 };
  });
  return { steps, total };
}
export const { steps, total } = timeline();
type Step = (typeof steps)[number];

export function at(step: Step, u: number): Position {
  let distance = clamp(u) * step.len;
  for (const [i, length] of step.seg.entries()) {
    if (distance <= length || i === step.seg.length - 1) {
      const a = step.path[i],
        b = step.path[i + 1];
      if (!a || !b) throw new Error("Incomplete segment");
      const v = clamp(distance / length);
      // On the way back, ease each leg separately. The marker uses the uneased fraction.
      const e = step.path.length > 20 ? sm(v) : v;
      return [
        mix(a[0], b[0], e),
        mix(a[1], b[1], e),
        mix(a[2], b[2], e),
        mix(a[3], b[3], e),
        i + v,
      ];
    }
    distance -= length;
  }
  throw new Error("A journey step needs at least two waypoints");
}
