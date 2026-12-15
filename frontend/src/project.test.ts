import { it, expect, vi, afterEach } from "vitest";
import { draft, readProject, examples, encode } from "./project";
import { getQuota, QuotaError } from "./api/client";

it("uses the original words offline and wraps long phrases into playable bars", () => {
  const p = draft("大雨下到半夜，我们躲在小卖铺门口等最后一班车。", "folk");
  expect(p.lines.map((l) => l.text).join("")).toBe(
    "大雨下到半夜我们躲在小卖铺门口等最后一班车",
  );
  expect(p.lines.every((l) => [...l.text].length <= 8)).toBe(true);
  expect(p.bpm).toBeLessThan(90);
});
it("copies project data without accepting identity, arbitrary fields or unknown versions", () => {
  const p = examples[0];
  const encoded = encode(p);
  const result = readProject({ ...encoded, key: "do not save" });
  expect(result.id).not.toBe(p.id);
  expect(result.lines).toEqual(p.lines);
  expect(result).not.toHaveProperty("key");
  expect(() => readProject({ ...encoded, version: 999 })).toThrow();
  expect(() => readProject({ ...encoded, lines: [] })).toThrow();
  expect(() =>
    readProject({ ...encoded, lines: [{ chord: "invalid", text: "test" }] }),
  ).toThrow();
});
it("imports legacy engine projects", () => {
  const result = readProject({
    title: "之前的歌",
    music: { bpm: 93, style: "pop" },
    sections: [{ type: "chorus", lines: [{ text: "夏天", chord: "Cmaj7" }] }],
    inspiration_text: "风",
  });
  expect(result.lines[0]).toMatchObject({ chord: "Cmaj7", section: "副歌" });
  expect(result.source).toBe("风");
});
afterEach(() => vi.unstubAllGlobals());
it("reports quota without sending session keys to the web server", async () => {
  const invoke = vi.fn().mockResolvedValue({ status: 402 });
  vi.stubGlobal("__TAURI__", { core: { invoke } });
  await expect(getQuota("session")).rejects.toBeInstanceOf(QuotaError);
  expect(invoke).toHaveBeenCalledWith("engine_request", {
    path: "/quota",
    text: "",
    key: "session",
  });
});
