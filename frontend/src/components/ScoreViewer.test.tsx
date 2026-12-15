import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Song } from "../types";
import { ScoreViewer } from "./ScoreViewer";

const alphatabMocks = vi.hoisted(() => ({
  tex: vi.fn(),
  destroy: vi.fn(),
  constructorShouldFail: false,
}));

vi.mock("@coderline/alphatab", () => ({
  AlphaTabApi: class {
    constructor() {
      if (alphatabMocks.constructorShouldFail) {
        throw new Error("alphaTab 不可用");
      }
    }

    tex = alphatabMocks.tex;
    destroy = alphatabMocks.destroy;
  },
}));

const song: Song = {
  id: "1",
  title: "夏夜",
  inspiration_text: "x",
  analysis: null,
  music: { key: "C", mode: "major", bpm: 88, style: "folk" },
  sections: [
    { type: "verse", lines: [{ text: "晚风吹过操场", chord: "C", syllables: [] }] },
    { type: "chorus", lines: [{ text: "那年夏天的我们", chord: "Am", syllables: [] }] },
  ],
  strumming: "folk",
  alphatex: null,
  created_at: "2026-12-11T00:00:00",
};

describe("ScoreViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    alphatabMocks.constructorShouldFail = false;
  });

  it("展示标题、和弦、歌词与节奏型", () => {
    render(<ScoreViewer song={song} />);
    expect(screen.getByText("夏夜")).toBeInTheDocument();
    expect(screen.getByText("C")).toBeInTheDocument();
    expect(screen.getByText("晚风吹过操场")).toBeInTheDocument();
    expect(screen.getByText(/民谣扫弦/)).toBeInTheDocument();
    expect(screen.getByText("主歌")).toBeInTheDocument();
    expect(screen.getByText("副歌")).toBeInTheDocument();
  });

  it("alphaTab 初始化失败时不阻塞文字谱", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    alphatabMocks.constructorShouldFail = true;
    const alphatexSong = { ...song, alphatex: "\\title '夏夜' ." };

    render(<ScoreViewer song={alphatexSong} />);

    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith("alphaTab 初始化失败", expect.any(Error)),
    );
    expect(screen.getByText("夏夜")).toBeInTheDocument();
    expect(screen.getByText("晚风吹过操场")).toBeInTheDocument();
    expect(alphatabMocks.tex).not.toHaveBeenCalled();
  });

  it("将 alphaTex 交给 alphaTab 并在卸载时销毁", async () => {
    const alphatexSong = { ...song, alphatex: "\\title '夏夜' ." };
    const { unmount } = render(<ScoreViewer song={alphatexSong} />);
    await waitFor(() => expect(alphatabMocks.tex).toHaveBeenCalledWith(alphatexSong.alphatex));
    expect(alphatabMocks.destroy).not.toHaveBeenCalled();
    unmount();
    expect(alphatabMocks.destroy).toHaveBeenCalledTimes(1);
  });
});
