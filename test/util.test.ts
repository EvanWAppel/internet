// @vitest-environment node
import { expect, it } from "vitest";
import { A, clamp, col, endA, K, mid, mix, N, O, P, Q, R, sm, T, Y } from "../src/util";

it("clamps to the unit interval or the supplied bounds", () => {
  expect([-1, 0.3, 2].map((x) => clamp(x))).toEqual([0, 0.3, 1]);
  expect([-3, 0, 10].map((x) => clamp(x, -2, 5))).toEqual([-2, 0, 5]);
});
it("interpolates linearly and eases each end of a move", () => {
  expect(mix(8, 0, 0.25)).toBe(6);
  expect([0, 0.25, 0.5, 0.75, 1].map(sm)).toEqual([0, 0.15625, 0.5, 0.84375, 1]);
});
it("orders the colours from the request to the wire", () => {
  expect(col).toEqual([Y, A, O, N, P, K]);
  expect(col).toEqual(["#ffd23f", "#ffa12e", "#f4703a", "#c92743", "#741d59", "#1c1533"]);
});
it("places rectangles by their corner, squares by their centre and text by its anchor", () => {
  expect(R(1, 2, 3, 4, "red")).toBe('<rect x="1" y="2" width="3" height="4" fill="red" />');
  expect(Q(4, 6, 5, "none", 'stroke="blue"')).toBe(
    '<rect x="1.5" y="3.5" width="5" height="5" fill="none" stroke="blue"/>',
  );
  expect(T(0, 5, 42)).toBe(
    '<text x="0" y="5" font-size="14" font-weight="600" fill="currentColor" >42</text>',
  );
  expect(T(1, 2, "Site", 16, mid, "red")).toBe(
    '<text x="1" y="2" font-size="16" font-weight="600" fill="red" text-anchor="middle">Site</text>',
  );
  expect(endA).toBe('text-anchor="end"');
});
