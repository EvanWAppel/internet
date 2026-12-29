// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { at, steps, total } from "../src/hero/journey";
import { legacyPath } from "./helpers/paths";
import { Page } from "./oracle/page";

it("matches all twelve legacy steps, their timing and positions between waypoints", async () => {
  // Expose the original closure only in the in-memory copy run by the harness.
  const html = readFileSync(legacyPath, "utf8").replace(
    "let time=0,",
    "window.journey = {steps,total,at}; let time=0,",
  );
  const page = await Page.boot({ html, width: 1024 });
  try {
    expect(page.errors).toEqual([]);
    const original = (
      page.window as unknown as { journey: { steps: typeof steps; total: number; at: typeof at } }
    ).journey;
    expect(steps).toHaveLength(12);
    expect(steps).toEqual(original.steps);
    expect(total).toBe(original.total);
    for (const [i, step] of steps.entries()) {
      const source = original.steps[i];
      if (!source) throw new Error("Missing legacy step");
      let distance = 0;
      const boundaries = step.seg.map((length) => {
        distance += length;
        return distance / step.len;
      });
      for (const u of [
        -1,
        0,
        ...boundaries,
        ...Array.from({ length: 101 }, (_, j) => j / 100),
        2,
      ]) {
        expect(at(step, u), `step ${i + 1} at ${u}`).toEqual(original.at(source, u));
      }
    }
  } finally {
    page.close();
  }
});
