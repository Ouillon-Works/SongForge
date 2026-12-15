import { useEffect, useRef } from "react";

import type { Song } from "../types";

const SECTION_NAMES: Record<Song["sections"][number]["type"], string> = {
  intro: "前奏",
  verse: "主歌",
  chorus: "副歌",
  bridge: "桥段",
  outro: "尾奏",
};

const STRUMMING_NAMES: Record<Song["strumming"], string> = {
  folk: "民谣扫弦 D-DU-UDU",
  ballad: "抒情分解 D--U--U-",
};

export function ScoreViewer({ song }: { song: Song }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let api: { destroy: () => void } | null = null;
    (async () => {
      try {
        if (!song.alphatex) return;
        const mod = await import("@coderline/alphatab");
        if (disposed || !containerRef.current) return;
        const alphatab = new mod.AlphaTabApi(containerRef.current, {});
        api = alphatab;
        alphatab.tex(song.alphatex);
      } catch (err) {
        // jsdom/离线环境下 alphaTab 不可用：文字谱仍可读，不阻塞
        console.error("alphaTab 初始化失败", err);
      }
    })();
    return () => {
      disposed = true;
      api?.destroy();
    };
  }, [song.id, song.alphatex]);

  return (
    <div className="score">
      <h2>{song.title}</h2>
      <p className="score-meta">
        调性 {song.music.key} · {song.music.bpm} BPM · {STRUMMING_NAMES[song.strumming]}
      </p>
      {song.sections.map((section, i) => (
        <section key={i}>
          <h3>{SECTION_NAMES[section.type]}</h3>
          {section.lines.map((line, j) => (
            <div key={j} className="line">
              <span className="chord">{line.chord}</span>
              <span className="lyric">{line.text}</span>
            </div>
          ))}
        </section>
      ))}
      {song.alphatex && <div ref={containerRef} />}
    </div>
  );
}

