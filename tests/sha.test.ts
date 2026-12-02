import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { sha256Sync } from "../src/lib/sha256";

describe("sha256 fallback", () => {
  it("matches node crypto", () => {
    for (const s of ["", "abc", "গাঁও সভা minutes\nItem 1", "x".repeat(1000)]) {
      expect(sha256Sync(s)).toBe(createHash("sha256").update(s).digest("hex"));
    }
  });
});
