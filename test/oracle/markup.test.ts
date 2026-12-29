// @vitest-environment node
import { expect, it, vi } from "vitest";
import { Page } from "./page";

it("serializes an unchanged SVG once and notices edits within and between frames", async () => {
  const page = await Page.boot({ html: '<svg id="sNet"><text>one</text></svg>', width: 1024 });
  try {
    const svg = page.window.document.querySelector("svg");
    const text = svg?.querySelector("text");
    if (!svg || !text) throw new Error("Missing SVG fixture");
    const reads = vi.spyOn(svg, "innerHTML", "get");
    page.window.requestAnimationFrame(() => {
      page.window.requestAnimationFrame(() => {
        text.setAttribute("x", "30");
      });
    });
    await page.act({ frames: 3 });
    text.textContent = "two";
    await Promise.resolve();
    await page.act({ frames: 2 });
    page.record("frames");
    const frames = page.lastLogs.frames;
    expect(frames?.length).toBe(5);
    expect(frames?.[0]?.[0]).toContain("<text>one</text>");
    expect(frames?.[1]?.[0]).toContain('<text x="30">one</text>');
    expect(frames?.[2]).toEqual(frames?.[1]);
    expect(frames?.[3]?.[0]).toContain('<text x="30">two</text>');
    expect(frames?.[4]).toEqual(frames?.[3]);
    expect(reads).toHaveBeenCalledTimes(3);
  } finally {
    page.close();
  }
});
