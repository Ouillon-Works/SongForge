import { useEffect, useMemo, useRef, useState } from "react";
import { arrange, Player } from "./music";
import type { Project } from "./project";
export function useTransport(p: Project) {
  const bars = useMemo(() => arrange(p.lines, p.pattern), [p.lines, p.pattern]);
  const [playing, setPlaying] = useState(false),
    [beat, setBeat] = useState(0),
    [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false),
    [range, setRange] = useState([1, bars.length]);
  const [tracks, setTracks] = useState({
    guitar: true,
    melody: true,
    click: false,
  });
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const position = useRef(0);
  const total = bars.length * 4;
  const current = Math.min(bars.length - 1, Math.floor(beat / 4));
  const seek = (n: number) => {
    position.current = Math.max(0, Math.min(n, total));
    setBeat(position.current);
    setOffset((x) => x + 1);
  };
  const pause = () => setPlaying(false);
  const toggle = () => setPlaying((x) => !x);
  const bpm = Math.round(p.bpm * speed);
  useEffect(() => {
    if (!playing) return;
    const from = loop
      ? (range[0] - 1) * 4
      : position.current >= total
        ? 0
        : Math.floor(position.current * 2) / 2;
    const player = new Player();
    let live = true;
    let lastPaint = -Infinity;
    let lastSlot = -1;
    void player
      .start(bars, {
        bpm,
        from,
        to: loop ? range[1] * 4 : total,
        loop,
        ...tracks,
        onProgress: (v) => {
          // Keep precise audio timing; repaint the full score only at note
          // boundaries or when the transport display needs a refresh.
          position.current = v;
          const now = performance.now();
          const slot = Math.floor(v * 2);
          if (slot !== lastSlot || now - lastPaint >= 90) {
            lastPaint = now;
            lastSlot = slot;
            setBeat(v);
          }
        },
        onEnd: () => {
          setPlaying(false);
          position.current = 0;
          setBeat(0);
        },
      })
      .catch(() => {
        if (live) {
          setError("无法启动音频，请检查播放设备。");
          setPlaying(false);
        }
      });
    return () => {
      live = false;
      player.stop();
    };
  }, [playing, offset, bars, bpm, total, loop, range, tracks]);
  const setLoopRange = (a: number, b: number) => {
    setRange([a, b]);
    setLoop(true);
    seek((a - 1) * 4);
  };
  const reset = () => {
    pause();
    seek(0);
    setLoop(false);
    setSpeed(1);
  };
  useEffect(() => {
    setRange([1, bars.length]);
    setLoop(false);
    if (position.current >= total) {
      position.current = total - 4;
      setBeat(position.current);
    }
  }, [p.id, bars.length, total]);
  return {
    bars,
    beat,
    speed,
    setSpeed,
    playing,
    pause,
    toggle,
    bpm,
    current,
    seek,
    total,
    tracks,
    setTracks,
    loop,
    setLoop,
    range,
    setLoopRange,
    reset,
    error,
    setError,
  };
}
export type Transport = ReturnType<typeof useTransport>;
