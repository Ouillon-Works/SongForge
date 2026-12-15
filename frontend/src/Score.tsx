import { useEffect, useRef, Fragment } from "react";
import {
  Plus,
  Repeat,
  Trash2,
  ChevronDown,
  Music2,
  Rows3,
  AlignLeft,
  AudioLines,
} from "lucide-react";
import type { Line, Project } from "./project";
import type { Transport } from "./useTransport";
import { shapes, type Bar } from "./music";
export const views = ["弹唱谱", "六线谱", "旋律简谱"];
const icons = [AlignLeft, Rows3, Music2];
const degrees = [
  "1",
  "♯1",
  "2",
  "♯2",
  "3",
  "4",
  "♯4",
  "5",
  "♯5",
  "6",
  "♯6",
  "7",
];
export function Tab({ bar, slot }: { bar: Bar; slot: number }) {
  return (
    <div className="tab" aria-label="吉他六线谱">
      {bar.tab.map((row, i) => (
        <div key={i}>
          <small>{"eBGDAE"[i]}</small>
          {row.map((f, j) => (
            <span key={j} className={slot === j ? "lit" : ""}>
              {f >= 0 ? <b>{f}</b> : null}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
function Numbers({ bar, slot }: { bar: Bar; slot: number }) {
  return (
    <div className="numbers">
      {Array.from({ length: 8 }, (_, i) => {
        const note = bar.melody.find((n) => n.start === i / 2);
        return (
          <span key={i} className={i === slot ? "lit" : ""}>
            {note ? (
              <b
                className={
                  note.pitch >= 72 ? "high" : note.pitch < 60 ? "low" : ""
                }
              >
                {degrees[note.pitch % 12]}
              </b>
            ) : (
              "·"
            )}
          </span>
        );
      })}
    </div>
  );
}
export function Chord({ name }: { name: string }) {
  const frets = shapes[name],
    first = Math.max(1, Math.max(...frets) - 3);
  return (
    <svg viewBox="0 0 66 62" className="diagram" aria-label={name + " 指法"}>
      {frets.map((_, i) => (
        <path
          key={i}
          stroke="currentColor"
          opacity=".55"
          d={`M${10 + i * 10} 14v44`}
        />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          stroke="currentColor"
          opacity={i ? ".55" : "1"}
          strokeWidth={!i && first === 1 ? 2 : 1}
          d={`M10 ${14 + i * 11}h50`}
        />
      ))}
      {first > 1 && (
        <text x="3" y="22" fontSize="8" fill="currentColor">
          {first}
        </text>
      )}
      {frets.map((n, i) =>
        n > 0 ? (
          <circle
            key={i}
            cx={10 + i * 10}
            cy={19.5 + (n - first) * 11}
            r="4.1"
            fill="var(--accent)"
          />
        ) : n === 0 ? (
          <circle
            key={i}
            cx={10 + i * 10}
            cy="6"
            r="2.6"
            stroke="currentColor"
            fill="none"
          />
        ) : (
          <text
            key={i}
            x={10 + i * 10}
            y="9"
            fontSize="11"
            textAnchor="middle"
            fill="currentColor"
          >
            ×
          </text>
        ),
      )}
    </svg>
  );
}
export function Score({
  p,
  t,
  view,
  setView,
  edit,
  choose,
}: {
  p: Project;
  t: Transport;
  view: number;
  setView: (n: number) => void;
  edit: (change: Partial<Project>) => void;
  choose: (i: number) => void;
}) {
  const current = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (t.playing)
      current.current?.scrollIntoView?.({
        block: "nearest",
        behavior: "smooth",
      });
  }, [t.current, t.playing, view]);
  const seek = (i: number) => {
    t.setLoop(false);
    t.seek(i * 4);
  };
  function update(i: number, change: Partial<Line>) {
    edit({
      lines: p.lines.map((line, n) =>
        n === i ? { ...line, ...change } : line,
      ),
    });
  }
  function insert(i: number) {
    if (p.lines.length >= 320) return;
    const lines = p.lines.slice();
    lines.splice(i + 1, 0, { text: "", chord: p.lines[i].chord });
    edit({ lines });
    seek(i + 1);
    requestAnimationFrame(() =>
      document.getElementById(`line${i + 1}`)?.focus(),
    );
  }
  function remove(i: number) {
    const lines = p.lines.slice();
    const [old] = lines.splice(i, 1);
    if (old.section && lines[i] && !lines[i].section)
      lines[i] = { ...lines[i], section: old.section };
    edit({ lines });
    seek(Math.min(i, lines.length - 1));
  }
  let nth = 0;
  return (
    <>
      <div className="tabs">
        {views.map((v, i) => {
          const Icon = icons[i];
          return (
            <button
              key={v}
              onClick={() => setView(i)}
              className={i === view ? "active" : ""}
            >
              <Icon />
              {v}
            </button>
          );
        })}
        <span className="spacer" />
        <small>
          {view === 2 ? "1 = C · 八分格" : `${p.lines.length} 小节`}
        </small>
      </div>
      <div className={"sheet view" + view}>
        {p.lines.map((line, i) => {
          const active = i === t.current;
          const slot = active && t.playing ? Math.floor((t.beat % 4) * 2) : -1;
          const next = line.section
            ? p.lines.findIndex((l, n) => n > i && l.section)
            : -1;
          const end = next === -1 ? p.lines.length : next;
          return (
            <Fragment key={i}>
              {line.section && (
                <div className="section">
                  <button
                    className="sectionName"
                    title="切换段落类型"
                    onClick={() =>
                      update(i, {
                        section:
                          line.section === "主歌"
                            ? "副歌"
                            : line.section === "副歌"
                              ? "桥段"
                              : "主歌",
                      })
                    }
                  >
                    {line.section}{" "}
                    <small>{String.fromCharCode(65 + (nth++ % 26))}</small>
                  </button>
                  <div />
                  <button
                    title="循环这一段"
                    aria-label={`循环第 ${i + 1} 至 ${end} 小节`}
                    className={
                      t.loop && t.range[0] === i + 1 && t.range[1] === end
                        ? "lit"
                        : ""
                    }
                    onClick={() =>
                      t.loop && t.range[0] === i + 1
                        ? t.setLoop(false)
                        : t.setLoopRange(i + 1, end)
                    }
                  >
                    <Repeat />
                  </button>
                </div>
              )}
              <div
                className={"measure " + (active ? "selected" : "")}
                ref={active ? current : null}
              >
                <button
                  aria-label={`定位第 ${i + 1} 小节`}
                  onClick={() => seek(i)}
                  className="barid"
                >
                  {active && t.playing ? (
                    <AudioLines />
                  ) : (
                    String(i + 1).padStart(2, "0")
                  )}
                </button>
                <button
                  className="chord"
                  title="更换和弦"
                  onClick={() => choose(i)}
                >
                  {line.chord}
                  <ChevronDown />
                </button>
                <div className="words">
                  {view === 1 ? (
                    <button className="notation" onClick={() => seek(i)}>
                      <Tab bar={t.bars[i]} slot={slot} />
                    </button>
                  ) : view === 2 ? (
                    <button className="notation" onClick={() => seek(i)}>
                      <Numbers bar={t.bars[i]} slot={slot} />
                    </button>
                  ) : null}
                  <input
                    id={`line${i}`}
                    maxLength={120}
                    aria-label={`第 ${i + 1} 小节歌词`}
                    value={line.text}
                    onFocus={() => {
                      if (!t.playing) seek(i);
                    }}
                    onChange={(e) => update(i, { text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing)
                        insert(i);
                    }}
                    placeholder="写下这一句…"
                  />
                </div>
                <div className="rowActions">
                  <button
                    title="在下方插入一行"
                    disabled={p.lines.length >= 320}
                    onClick={() => insert(i)}
                  >
                    <Plus />
                  </button>
                  <button
                    title="删除这一行"
                    disabled={p.lines.length === 1}
                    onClick={() => remove(i)}
                  >
                    <Trash2 />
                  </button>
                </div>
                {view === 0 && (
                  <div className="beats" aria-hidden>
                    {[0, 1, 2, 3].map((k) => (
                      <i
                        key={k}
                        className={
                          active && k === Math.floor(t.beat % 4) ? "hit" : ""
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
