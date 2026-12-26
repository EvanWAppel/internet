// @vitest-environment node
import { describe, expect, it } from "vitest";
import { layout, REGIMES } from "./layout";

const prof = (w: number) => Math.round(layout(w).boxes.prof?.width ?? 0);

describe("layout regimes land in the branches the script tests", () => {
  it("desktop: wide viewport, wide route line", () => {
    expect(REGIMES.desktop).toBeGreaterThan(860);
    expect(prof(REGIMES.desktop)).toBeGreaterThanOrEqual(700);
  });
  it("mid: narrow viewport but route line still >=700", () => {
    expect(REGIMES.mid).toBeLessThanOrEqual(860);
    expect(prof(REGIMES.mid)).toBeGreaterThanOrEqual(700);
  });
  it("tablet: route line in 520..699", () => {
    expect(prof(REGIMES.tablet)).toBeGreaterThanOrEqual(520);
    expect(prof(REGIMES.tablet)).toBeLessThan(700);
  });
  it("phone: route line under 520", () => {
    expect(prof(REGIMES.phone)).toBeLessThan(520);
  });
  it("the hero square keeps its 300 px floor on desktop", () => {
    expect(layout(REGIMES.desktop).boxes.sq?.width).toBeGreaterThanOrEqual(300);
  });
});
