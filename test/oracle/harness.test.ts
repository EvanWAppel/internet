// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { legacyPath } from "../helpers/paths";
import type { Page } from "./page";
import { type PageScenario, pageScenarios } from "./pageScenarios";
import { playPage } from "./playPage";

const html = readFileSync(legacyPath, "utf8");
const scenario = (id: string): PageScenario => {
  const sc = pageScenarios.find((s) => s.id === id);
  if (!sc) throw new Error(`no scenario ${id}`);
  return sc;
};

describe("page harness", () => {
  it("scenario ids are unique", () => {
    const ids = pageScenarios.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is deterministic: the same scenario twice gives the same trace", async () => {
    const sc = scenario("controls");
    expect(await playPage(html, sc)).toEqual(await playPage(html, sc));
  });

  it("freezes time while the hero is off screen and resumes without a jump", async () => {
    const { records } = await playPage(html, scenario("gating"));
    const at = (label: string) => records.find((r) => r.label === label)?.attrs.scrub;
    // Steps 3 and 4 are { hide } and 40 frames off screen.
    expect(at("4:frames")).toBe(at("3:hide"));
    // One frame after { show } advances by at most one clamped dt, not the time away.
    const before = Number(at("4:frames"));
    const after = Number(records.find((r) => r.label === "6:frames")?.attrs.scrub);
    expect(after - before).toBeLessThanOrEqual(25 * 0.05 + 1e-9);
  });

  // The hero fits ring details by measured width: full text, a short form, or nothing; and it
  // shrinks the core text when too wide. The measureText stub must reach every branch, or a
  // regression in one would go unseen (PRD "Page oracle").
  it("reaches every text-fitting branch across the journey scenarios", async () => {
    const LONG = [/^Port \d+ to \d+$/, /^[\d.]+ to [\d.]+, TTL \d+$/, /^To the /];
    const SHORT = [/^Port \d+$/, /^TTL \d+$/, /^To (?!the )/];
    const seen = new Set<string>();
    const scan = (p: Page) => {
      const log = p.lastLogs.cv ?? [];
      log.forEach((c, j) => {
        if (c[0] !== "measureText") return;
        const s = String(c[1]);
        if (s === "GET /" || s === "200 OK")
          seen.add(log[j + 1]?.[0] === "=font" ? "core-shrunk" : "core-fits");
        if (!LONG.some((re) => re.test(s))) return;
        const next = log[j + 1];
        if (next?.[0] === "fillText" && next[1] === s) {
          seen.add("long");
          return;
        }
        const short = next?.[0] === "measureText" ? String(next[1]) : "";
        if (!SHORT.some((re) => re.test(short))) return;
        const after = log[j + 2];
        seen.add(after?.[0] === "fillText" && after[1] === short ? "short" : "none");
      });
    };
    for (const id of [
      "journey-desktop",
      "journey-mid",
      "journey-tablet",
      "journey-phone",
      "journey-small",
      "journey-wide-font",
    ])
      await playPage(html, scenario(id), scan);
    expect([...seen].sort()).toEqual(["core-fits", "core-shrunk", "long", "none", "short"]);
  });
});
