import {
  AudioLines,
  Guitar,
  Minus,
  Plus,
  Metronome,
  Play,
  Pause,
  Repeat,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Headphones,
  Music2,
  ChevronDown,
} from "lucide-react";
import { Chord } from "./Score";
import { patterns, type Project } from "./project";
import type { Transport } from "./useTransport";
import type { Pattern } from "./music";
type Props = { p: Project; t: Transport };
export function Inspector({
  p,
  t,
  edit,
  practice,
  choose,
}: {
  edit: (c: Partial<Project>) => void;
  practice: boolean;
  choose: (i: number) => void;
} & Props) {
  const chords = [...new Set(p.lines.map((l) => l.chord))],
    chord = p.lines[t.current].chord;
  const pattern =
    p.pattern === "pick"
      ? ["P", "i", "m", "a", "P", "m", "i", "a"]
      : p.pattern === "bass"
        ? ["Pm", "a", "P", "m", "Pa", "i", "P", "m"]
        : ["↓", "–", "↓", "↑", "↓", "–", "↓", "↑"];
  const options = p.lines.map((_, i) => (
    <option key={i} value={i + 1}>
      第 {i + 1} 小节
    </option>
  ));
  return (
    <aside className="inspector">
      <h3>
        {practice ? <Headphones /> : <SlidersHorizontal />}
        {practice ? "练习设置" : "编配设置"}
      </h3>
      {practice ? (
        <>
          <div className="label">
            练习速度 <strong>{t.bpm} BPM</strong>
          </div>
          <div className="segment">
            {[0.5, 0.75, 1, 1.25].map((n) => (
              <button
                key={n}
                onClick={() => t.setSpeed(n)}
                className={n === t.speed ? "on" : ""}
              >
                {n}×
              </button>
            ))}
          </div>
          <div className="label">
            区间循环
            <button
              onClick={() => {
                if (t.loop) t.setLoop(false);
                else t.setLoopRange(...(t.range as [number, number]));
              }}
              className={t.loop ? "lit" : ""}
            >
              <Repeat />
              {t.loop ? "已开启" : "已关闭"}
            </button>
          </div>
          <div className="ab">
            <select
              aria-label="循环起点"
              value={t.range[0]}
              onChange={(e) =>
                t.setLoopRange(
                  +e.target.value,
                  Math.max(+e.target.value, t.range[1]),
                )
              }
            >
              {options}
            </select>
            至
            <select
              aria-label="循环终点"
              value={t.range[1]}
              onChange={(e) =>
                t.setLoopRange(
                  Math.min(+e.target.value, t.range[0]),
                  +e.target.value,
                )
              }
            >
              {options}
            </select>
          </div>
          <div className="label">播放声部</div>
          {(["guitar", "melody", "click"] as const).map((k, i) => (
            <button
              key={k}
              className="track"
              onClick={() => t.setTracks({ ...t.tracks, [k]: !t.tracks[k] })}
            >
              {["吉他伴奏", "旋律提示", "节拍器"][i]}
              {t.tracks[k] ? <Volume2 className="lit" /> : <VolumeX />}
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="label">
            速度{" "}
            <div className="counter">
              <button
                aria-label="减速"
                disabled={p.bpm <= 40}
                onClick={() => edit({ bpm: p.bpm - 1 })}
              >
                <Minus />
              </button>
              <b>
                {p.bpm} <small>BPM</small>
              </b>
              <button
                aria-label="加速"
                disabled={p.bpm >= 180}
                onClick={() => edit({ bpm: p.bpm + 1 })}
              >
                <Plus />
              </button>
            </div>
          </div>
          <input
            aria-label="曲速"
            type="range"
            min="40"
            max="180"
            value={p.bpm}
            style={{ backgroundSize: `${(p.bpm - 40) / 1.4}% 100%` }}
            onChange={(e) => edit({ bpm: +e.target.value })}
          />
          <div className="label">伴奏方式</div>
          <div className="segment">
            {(["pick", "strum", "bass"] as Pattern[]).map((k) => (
              <button
                key={k}
                className={k === p.pattern ? "on" : ""}
                onClick={() => edit({ pattern: k })}
              >
                {patterns[k]}
              </button>
            ))}
          </div>
          <div className="rhythm">
            {pattern.map((s, k) => (
              <div
                key={k}
                className={
                  t.playing && Math.floor((t.beat % 4) * 2) === k ? "lit" : ""
                }
              >
                <small>{k % 2 ? "&" : k / 2 + 1}</small>
                <b>{s}</b>
              </div>
            ))}
          </div>
        </>
      )}
      <hr />
      <div className="label">
        和弦指法{" "}
        <button onClick={() => choose(t.current)}>
          换和弦
          <ChevronDown />
        </button>
      </div>
      <div className="chordGrid">
        {chords.map((c) => (
          <button
            key={c}
            className={c === chord ? "on" : ""}
            title={`查看 ${c} 所在小节`}
            onClick={() => {
              t.setLoop(false);
              t.seek(4 * p.lines.findIndex((l) => l.chord === c));
            }}
          >
            <b>{c}</b>
            <Chord name={c} />
          </button>
        ))}
      </div>
      <p className="hint">
        {p.pattern === "strum"
          ? "↓ 下扫 · ↑ 上扫 · – 留空"
          : "P 拇指 · i 食指 · m 中指 · a 无名指"}
      </p>
      <div className="tip">
        <Guitar />
        <span>
          {p.pattern === "strum"
            ? "上扫时轻带高音三弦，手腕保持放松。"
            : p.pattern === "bass"
              ? "先单练拇指的低音线，再加入高音弦。Pm 和 Pa 表示同时拨弦。"
              : "让拇指稳稳落在第 1、3 拍，其他手指依次拨响高音弦。"}
        </span>
      </div>
    </aside>
  );
}
function clock(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
export function Dock({ p, t }: Props) {
  return (
    <footer>
      <div className="now">
        <img
          loading="lazy"
          src={`${import.meta.env.BASE_URL}cover${p.art}.webp`}
          alt=""
        />
        <div>
          <b>{p.title || "未命名"}</b>
          <small>
            {patterns[p.pattern]} · {t.bpm} BPM
          </small>
        </div>
      </div>
      <div className="transport">
        <div className="controls">
          <button
            title="循环播放"
            className={t.loop ? "lit" : ""}
            onClick={() => t.setLoop(!t.loop)}
          >
            <Repeat />
          </button>
          <button
            title="上一小节"
            onClick={() => {
              t.setLoop(false);
              t.seek(4 * (t.current - 1));
            }}
          >
            <SkipBack fill="currentColor" />
          </button>
          <button
            aria-label={t.playing ? "暂停" : "播放"}
            title="播放 / 暂停（空格）"
            className="play"
            onClick={t.toggle}
          >
            {t.playing ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
          </button>
          <button
            title="下一小节"
            onClick={() => {
              t.setLoop(false);
              t.seek(4 * ((t.current + 1) % p.lines.length));
            }}
          >
            <SkipForward fill="currentColor" />
          </button>
          <button
            title="节拍器"
            className={t.tracks.click ? "lit" : ""}
            onClick={() => t.setTracks({ ...t.tracks, click: !t.tracks.click })}
          >
            <Metronome />
          </button>
        </div>
        <div className="scrub">
          {clock((t.beat * 60) / t.bpm)}
          <input
            type="range"
            min="0"
            max={t.total}
            step="0.01"
            aria-label="播放位置"
            value={t.beat}
            style={{ backgroundSize: `${(100 * t.beat) / t.total}% 100%` }}
            onChange={(e) => {
              t.setLoop(false);
              t.seek(+e.target.value);
            }}
          />
          {clock((t.total * 60) / t.bpm)}
        </div>
      </div>
      <div className="mixer">
        {(["guitar", "melody"] as const).map((k, i) => (
          <button
            key={k}
            aria-pressed={t.tracks[k]}
            className={t.tracks[k] ? "enabled" : ""}
            onClick={() => t.setTracks({ ...t.tracks, [k]: !t.tracks[k] })}
          >
            {i ? <Music2 /> : <Guitar />}
            {i ? "旋律" : "吉他"}
            {t.tracks[k] ? <AudioLines /> : <VolumeX />}
          </button>
        ))}
      </div>
    </footer>
  );
}
