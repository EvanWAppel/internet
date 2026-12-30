// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { build } from "vite";
import { beforeAll, expect, it } from "vitest";
import { legacyPath, root } from "../helpers/paths";
import { Page } from "./page";
import { pageScenarios } from "./pageScenarios";
import type { PageTrace } from "./playPage";

const legacy = readFileSync(legacyPath, "utf8");
let html: string;
let css: string;

beforeAll(async () => {
  const result = await build({ root, envFile: false, logLevel: "error", build: { write: false } });
  if (!("output" in result)) throw new Error("Expected a single page build");
  const entry = result.output.find((file) => file.type === "chunk" && file.isEntry);
  const shell = result.output.find((file) => file.fileName === "index.html");
  const sheet = result.output.find((file) => file.fileName.endsWith(".css"));
  if (entry?.type !== "chunk" || shell?.type !== "asset") throw new Error("Missing browser entry");
  css = sheet?.type === "asset" ? String(sheet.source) : "";
  const source = String(shell.source);
  const tag = source.match(/<script type="module"[^>]*><\/script>/)?.[0];
  if (!tag?.includes(entry.fileName)) throw new Error("Missing module script");
  if (sheet && !source.includes(sheet.fileName)) throw new Error("Missing stylesheet link");
  // jsdom runs classic scripts as it parses the page. Move the production
  // entry to the end of the body so it sees the same DOM as a deferred module.
  html = source
    .replace(tag, "")
    .replace("</body>", () => `<script>(()=>{"use strict";\n${entry.code}\n})();</script></body>`);
});

it("ships the legacy stylesheet verbatim, including the colour schemes and breakpoints", () => {
  const sheet = legacy.split("<style>")[1]?.split("</style>")[0];
  expect(sheet).toBeDefined();
  expect(readFileSync(resolve(root, "src/styles.css"), "utf8")).toBe(sheet);
  expect(css).toContain(sheet?.trim());
});

it.each(pageScenarios.map((sc) => [sc.id, sc] as const))(
  "matches legacy and the committed golden for %s",
  async (id, sc) => {
    const original = await Page.boot({ html: legacy, ...sc.options });
    try {
      const port = await Page.boot({ html, ...sc.options });
      try {
        const trace: PageTrace = { id, static: port.staticText(), records: [] };
        expect(trace.static).toEqual(original.staticText());
        function compare(label: string) {
          expect(original.errors).toEqual([]);
          expect(port.errors).toEqual([]);
          const record = port.record(label);
          expect(record, label).toEqual(original.record(label));
          expect(port.domState(), label).toBe(original.domState());
          // Compare the unrounded calls and DOM strings while both pages are on
          // the same frame. Keep only the compact records for the file comparison.
          for (const key of new Set([
            ...Object.keys(port.lastLogs),
            ...Object.keys(original.lastLogs),
          ])) {
            expect(
              isDeepStrictEqual(port.lastLogs[key], original.lastLogs[key]),
              `${label} ${key} differs before rounding`,
            ).toBe(true);
          }
          trace.records.push(record);
        }
        compare("boot");
        for (const [i, step] of sc.steps.entries()) {
          await Promise.all([port.act(step), original.act(step)]);
          compare(`${i + 1}:${Object.keys(step)[0]}`);
        }
        const golden = readFileSync(resolve(root, "test/golden/page", `${id}.json`), "utf8");
        expect(`${JSON.stringify(trace, null, 1)}\n`).toBe(golden);
      } finally {
        port.close();
      }
    } finally {
      original.close();
    }
  },
);

it("reports a failed font load and keeps drawing with fallback metrics", async () => {
  const fallback = html.replace(
    "<script>",
    `<script>
 document.fonts.load = () => Promise.reject(new Error("font unavailable"));
 console.error = error => { document.body.dataset.fontError = error.message; };
 `,
  );
  const page = await Page.boot({ html: fallback, width: 1024, visible: ["hero"] });
  try {
    expect(page.window.document.body.dataset.fontError).toBe("font unavailable");
    page.record("boot");
    await page.act({ frames: 1 });
    expect(page.record("after failure").canvases.cv?.calls).toBeGreaterThan(0);
    expect(page.errors).toEqual([]);
  } finally {
    page.close();
  }
});
