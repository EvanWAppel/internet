// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bitsOf } from "../src/demos/bitsOf";
import { find } from "../src/demos/find";

describe("least-cost route", () => {
  it("routes around a broken link and restores the original path on repair", () => {
    const dead = new Set<number>();
    const shortest = { r: ["You", "A", "C", "D", "Site"], c: 8 };
    expect(find(dead)).toEqual(shortest);
    dead.add(6);
    expect(find(dead)).toEqual({ r: ["You", "A", "C", "E", "Site"], c: 9 });
    dead.add(7);
    expect(find(dead)).toEqual({ r: ["You", "A", "D", "Site"], c: 10 });
    dead.clear();
    expect(find(dead)).toEqual(shortest);
  });
  it("reports no route if either endpoint is isolated", () => {
    for (const cuts of [
      [0, 1],
      [9, 10],
    ])
      expect(find(new Set(cuts))).toEqual({ r: [], c: 0 });
  });
});
describe("UTF-8 on the wire", () => {
  it.each([
    ["", "00100000"],
    ["A", "01000001"],
    ["ABC", "010000010100001001000011"],
    ["é€", "11000011101010011110001010000010"],
    ["😀A", "11110000100111111001100010000000"],
  ])("shows up to four bytes of %j, even when the last character is split", (input, bits) => {
    expect(bitsOf(input)).toEqual([...bits].map(Number));
  });
});
