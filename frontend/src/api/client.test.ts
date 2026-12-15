import { it, expect, vi, afterEach } from "vitest";
import { getQuota } from "./client";
afterEach(() => vi.unstubAllGlobals());
it("does not forward desktop API keys to the dev server", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await expect(getQuota("demo")).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
