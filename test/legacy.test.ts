import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// legacy/index.html is the oracle (D-002). If it changes, every golden is suspect.
const LEGACY_SHA256 = "2b4864ce7f0298fc876760009946d8fe6a850d02e25f8419a23b07d52d1c3c38";

describe("legacy oracle", () => {
  it("is the artifact exactly as imported", () => {
    const bytes = readFileSync(resolve(import.meta.dirname, "../legacy/index.html"));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(LEGACY_SHA256);
  });
});
