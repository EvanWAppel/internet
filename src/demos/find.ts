export const vertices = {
  You: [0, 0.5],
  A: [0.25, 0],
  B: [0.25, 1],
  C: [0.5, 0.5],
  D: [0.75, 0],
  E: [0.75, 1],
  Site: [1, 0.5],
} as const;
export type Router = keyof typeof vertices;
export const routers = Object.keys(vertices) as Router[];
export const edges: readonly [Router, Router, number][] = [
  ["You", "A", 2],
  ["You", "B", 3],
  ["A", "C", 2],
  ["B", "C", 2],
  ["A", "D", 6],
  ["B", "E", 5],
  ["C", "D", 2],
  ["C", "E", 3],
  ["D", "E", 1],
  ["D", "Site", 2],
  ["E", "Site", 2],
];

// Dijkstra visits routers in display order when costs tie. Keeping the first
// equal-cost path makes the highlighted route predictable after a cut.
export function find(dead: ReadonlySet<number>): { r: Router[]; c: number } {
  const cost: Partial<Record<Router, number>> = { You: 0 };
  const previous: Partial<Record<Router, Router>> = {};
  const remaining = new Set(routers);
  while (remaining.size) {
    let current: Router | undefined;
    let best = Infinity;
    for (const router of remaining) {
      const distance = cost[router] ?? Infinity;
      if (distance < best) {
        current = router;
        best = distance;
      }
    }
    if (!current || current === "Site") break;
    remaining.delete(current);
    for (const [i, [a, b, weight]] of edges.entries()) {
      if (dead.has(i)) continue;
      const next = a === current ? b : b === current ? a : undefined;
      if (next && best + weight < (cost[next] ?? Infinity)) {
        cost[next] = best + weight;
        previous[next] = current;
      }
    }
  }
  if (cost.Site === undefined) return { r: [], c: 0 };
  const path: Router[] = [];
  for (let router: Router | undefined = "Site"; router; router = previous[router])
    path.unshift(router);
  return { r: path, c: cost.Site };
}
