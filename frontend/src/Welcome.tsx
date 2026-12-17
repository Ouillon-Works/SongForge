import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  PenLine,
  Check,
} from "lucide-react";
import { examples, draft, type Project } from "./project";
import { useTransport } from "./useTransport";
import { Tab } from "./Score";
import "./Welcome.css";

const excerpt = { ...examples[0], lines: examples[0].lines.slice(0, 4) };
const titles = ["", "听听第一句怎么唱", "对着六线谱慢慢弹", "换成你自己的词"];
const labels = ["听旋律", "看指法", "写歌词"];

export function Welcome({ onFinish }: { onFinish: (song?: Project) => void }) {
  const [step, setStep] = useState(0);
  const [text, setText] = useState("");
  const [style, setStyle] = useState<Project["genre"]>("folk");
  const [error, setError] = useState("");
  const focus = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const t = useTransport(excerpt);
  useEffect(() => {
    if (root.current) root.current.scrollTop = 0;
    focus.current?.focus({ preventScroll: true });
  }, [step]);
  function go(n: number) {
    t.reset();
    t.setError("");
    setStep(n);
    t.setTracks({ guitar: true, melody: n !== 2, click: false });
    if (n === 2) {
      t.setSpeed(0.5);
      t.setLoopRange(1, 1);
    }
  }
  function write() {
    try {
      onFinish(draft(text, style));
    } catch (e) {
      setError(e instanceof Error ? e.message : "请检查歌词。");
    }
  }
  const player = (label: string) => (
    <button
      className="listenDemo"
      onClick={() => {
        t.setError("");
        t.toggle();
      }}
    >
      <span>
        {t.playing ? (
          <Pause fill="currentColor" />
        ) : (
          <Play fill="currentColor" />
        )}
      </span>
      {t.playing ? "暂停试听" : label}
    </button>
  );
  return (
    <div ref={root} className={`welcome ${step ? "lesson" : "intro"}`}>
      <div className="welcomePage">
        <div className="welcomeHead">
          <div className="wordmark">
            <img src={`${import.meta.env.BASE_URL}brand.png`} alt="" />
            SongForge
          </div>
          <button className="skipTour" onClick={() => onFinish()}>
            {step ? "跳过引导" : "直接进入工作台"}
            <ArrowRight />
          </button>
        </div>
        <div className="welcomeBody">
          {!step ? (
            <>
              <div className="overline">
                Ouillon Works <span /> 我们的理念
              </div>
              <h1 tabIndex={-1} ref={focus}>
                把你写下的话，
                <br />
                <em>唱成自己的歌。</em>
              </h1>
              <p>
                我们相信，每个人都有值得唱出来的故事。哪怕不懂乐理，也可以从日记里的一句话开始。SongForge
                帮你配上和弦和旋律，怎么改、怎么唱，由你决定。
              </p>
              <div className="welcomeActions">
                <button className="startTour" onClick={() => go(1)}>
                  开始使用引导 <ArrowRight />
                </button>
                <button className="quickWrite" onClick={() => go(3)}>
                  <PenLine />
                  直接写歌
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="lessonSteps" aria-label="使用引导">
                {labels.map((label, i) => (
                  <button
                    key={label}
                    aria-current={i + 1 === step ? "step" : undefined}
                    onClick={() => go(i + 1)}
                  >
                    <span>{i + 1 < step ? <Check /> : i + 1}</span>
                    {label}
                  </button>
                ))}
              </div>
              <h1 tabIndex={-1} ref={focus}>
                {titles[step]}
              </h1>
              {step === 1 && (
                <>
                  <p>
                    点播放，跟着《山风来信》哼几句。每行是一小节，左边的字母是和弦。点任意一行，可以从那句开始听。
                  </p>
                  <div className="sampleBox">
                    <div className="sampleTop">
                      {player("播放示例")}
                      <small>民谣 · 78 BPM</small>
                    </div>
                    {excerpt.lines.map((l, i) => (
                      <button
                        className="sampleLine"
                        key={l.text}
                        aria-pressed={t.current === i}
                        onClick={() => {
                          t.seek(i * 4);
                          if (!t.playing) t.toggle();
                        }}
                      >
                        <b>{l.chord}</b>
                        {l.text}
                        <span>
                          {t.current === i && t.playing
                            ? "播放中"
                            : `0${i + 1}`}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <p>
                    从左往右读，最上面是最细的弦。数字代表品位，0
                    表示空弦。第一音是五弦三品，按住 C
                    和弦，跟着亮起的数字拨弦。
                  </p>
                  <div className="sampleBox">
                    <div className="sampleTop">
                      {player("半速跟弹")}
                      <small>第 1 小节循环 · 39 BPM</small>
                    </div>
                    <div className="sampleTab">
                      <Tab
                        bar={t.bars[0]}
                        slot={t.playing ? Math.floor((t.beat % 4) * 2) : 0}
                      />
                    </div>
                    <div className="fingerLine">
                      {["P", "i", "m", "a", "P", "m", "i", "a"].map((v, i) => (
                        <span key={i}>{v}</span>
                      ))}
                    </div>
                    <small>P 拇指　i 食指　m 中指　a 无名指</small>
                  </div>
                </>
              )}
              {step === 3 && (
                <>
                  <p>
                    写一两句想唱的话，用逗号或换行分句。选好伴奏，生成后点工作台底部的播放键，就能试听自己的歌。
                  </p>
                  <div className="sampleBox">
                    <textarea
                      aria-label="我的歌词"
                      value={text}
                      maxLength={2000}
                      rows={3}
                      placeholder="比如：傍晚最后一班船，捎来你写的信"
                      onChange={(e) => {
                        setText(e.target.value);
                        setError("");
                      }}
                    />
                    <div className="styleChoice">
                      {(["folk", "pop"] as const).map((g) => (
                        <button
                          key={g}
                          aria-pressed={g === style}
                          onClick={() => setStyle(g)}
                        >
                          {g === "folk" ? "民谣 · 分解" : "流行 · 扫弦"}
                        </button>
                      ))}
                    </div>
                    <small>作品只保存在当前浏览器。用「导出」备份工程。</small>
                    {error && <p role="alert">{error}</p>}
                  </div>
                </>
              )}
              <div className="welcomeActions">
                <button className="backStep" onClick={() => go(step - 1)}>
                  <ArrowLeft />
                  上一步
                </button>
                <button
                  className="startTour"
                  disabled={step === 3 && !text.trim()}
                  onClick={() => (step === 3 ? write() : go(step + 1))}
                >
                  {["", "下一步：看指法", "下一步：写歌词", "生成弹唱谱"][step]}
                  <ArrowRight />
                </button>
              </div>
            </>
          )}
          {t.error && <p role="alert">{t.error}</p>}
        </div>
        {!step && (
          <div className="welcomeFoot">
            <span>OUILLON WORKS　 /　原创音乐工作台</span>
            <div className="listenStrip">
              {player("试听《山风来信》")}
              <div className="wave" aria-hidden="true">
                {Array.from({ length: 34 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      height:
                        4 + Math.abs(Math.sin(i * 8) * Math.cos(i * 0.34)) * 25,
                      opacity: i < (t.beat / t.total) * 34 ? 1 : 0.45,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
