import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Download,
  PanelLeft,
  AudioLines,
  Lightbulb,
  Settings2,
  Headphones,
  ChevronRight,
  Undo2,
  Redo2,
  HardDrive,
  FileUp,
  X,
  FileMusic,
  FileJson,
  Check,
  Music2,
  Pencil,
  SlidersHorizontal,
  Metronome,
  Sparkles,
  NotebookPen,
  Trash2,
  Library,
  Sun,
  Moon,
} from "lucide-react";
import { generateSong, getQuota } from "./api/client";
import {
  draft,
  examples,
  encode,
  readProject,
  download,
  type Project,
} from "./project";
import { shapes, toMidi } from "./music";
import { useTransport } from "./useTransport";
import { Score, Chord } from "./Score";
import { Inspector, Dock } from "./Controls";
import "./App.css";
import { Welcome } from "./Welcome";
import { offlineWorker } from "./offline";

const welcomeMark = "songforge.welcome.v1";
function needsWelcome() {
  if (window.__TAURI__) return false;
  if (location.hash === "#welcome") return true;
  try {
    return !localStorage.getItem(welcomeMark);
  } catch {
    return true;
  }
}
function finishWelcome() {
  try {
    localStorage.setItem(welcomeMark, "done");
  } catch {
    /* Storage is optional. */
  }
  if (location.hash === "#welcome")
    history.replaceState(null, "", location.pathname + location.search);
}

const store = "songforge.studio.v1";
function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(store) ?? "null");
    if (data) {
      const songs: Project[] = data.songs.map((s: unknown) =>
        readProject(s, true),
      );
      if (!songs.length) throw Error();
      return { songs, active: data.active, light: !!data.light, failed: false };
    }
  } catch {
    return {
      songs: examples,
      active: examples[0].id,
      light: false,
      failed: true,
    };
  }
  return {
    songs: examples,
    active: examples[0].id,
    light: false,
    failed: false,
  };
}
type Modal =
  | ""
  | "新建作品"
  | "灵感库"
  | "导出作品"
  | "工作台设置"
  | "编辑作品"
  | "更换和弦"
  | "删除作品";
function controlsStudio() {
  return (
    offlineWorker()?.controller?.scriptURL ===
    new URL(`${import.meta.env.BASE_URL}sw.js`, location.href).href
  );
}

function OfflineStatus() {
  const sw = offlineWorker();
  const [ready, setReady] = useState(controlsStudio);
  useEffect(() => {
    if (!sw) return;
    const update = () => setReady(controlsStudio());
    sw.addEventListener("controllerchange", update);
    update();
    return () => sw.removeEventListener("controllerchange", update);
  }, [sw]);
  return (
    <p role="status">
      {ready
        ? "已可离线使用。断网后，用这个浏览器打开原网址即可继续创作。"
        : sw
          ? "离线缓存尚未就绪，请保持联网。"
          : "当前浏览器不支持离线缓存，请联网使用。"}
    </p>
  );
}

export default function App() {
  const [initial] = useState(restore);
  const [welcoming, setWelcoming] = useState(needsWelcome);
  const [songs, setSongs] = useState<Project[]>(initial.songs),
    [active, setActive] = useState<string>(initial.active);
  const p = songs.find((item) => item.id === active) ?? songs[0];
  const [saved, setSaved] = useState(!initial.failed),
    [light, setLight] = useState(initial.light);
  const [modal, setModal] = useState<Modal>(""),
    [view, setView] = useState(0),
    [practice, setPractice] = useState(false);
  const [rail, setRail] = useState(false),
    [drawer, setDrawer] = useState(false);
  const [previous, setPrevious] = useState<Project[]>([]),
    [next, setNext] = useState<Project[]>([]);
  const [line, setLine] = useState(0),
    [text, setText] = useState(""),
    [genre, setGenre] = useState<Project["genre"]>("folk");
  const [cloud, setCloud] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [key, setKey] = useState(""),
    [title, setTitle] = useState(""),
    [art, setArt] = useState(0),
    [source, setSource] = useState("");
  const pane = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const t = useTransport(p);
  useEffect(() => {
    if (initial.failed || welcoming) return;
    try {
      localStorage.setItem(
        store,
        JSON.stringify({ songs: songs.map(encode), active, light }),
      );
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [songs, active, light, initial.failed, welcoming]);
  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal();
  }, [modal]);
  function open(m: Modal) {
    setMessage("");
    setModal(m);
    setDrawer(false);
    if (m) {
      setRail(false);
      t.pause();
      setCloud(false);
    }
    if (m === "编辑作品") {
      setTitle(p.title);
      setArt(p.art);
      setSource(p.source);
    }
  }
  function showWelcome() {
    t.pause();
    open("");
    setRail(false);
    setWelcoming(true);
  }
  useEffect(() => {
    function followWelcomeLink() {
      if (!window.__TAURI__ && !busy && !modal && location.hash === "#welcome")
        showWelcome();
    }
    window.addEventListener("hashchange", followWelcomeLink);
    return () => window.removeEventListener("hashchange", followWelcomeLink);
  });
  function go(id: string) {
    t.reset();
    setPrevious([]);
    setNext([]);
    setActive(id);
    setView(0);
    setPractice(false);
    setRail(false);
    open("");
    if (pane.current) pane.current.scrollTop = 0;
  }
  function add(project: Project) {
    setSongs((s) => [project, ...s]);
    setText("");
    go(project.id);
  }
  function replace(item: Project) {
    if (p.lines !== item.lines) t.pause();
    setSongs((s) => s.map((song) => (song.id === p.id ? item : song)));
  }
  function edit(change: Partial<Project>) {
    setPrevious((old) => [p, ...old].slice(0, 80));
    setNext([]);
    replace({ ...p, ...change });
  }
  function undo(back = true) {
    const stack = back ? previous : next;
    if (!stack.length) return;
    replace(stack[0]);
    (back ? setPrevious : setNext)(stack.slice(1));
    (back ? setNext : setPrevious)((old) => [p, ...old]);
  }
  function choose(i: number) {
    setLine(i);
    open("更换和弦");
  }
  function fail(error: unknown) {
    setMessage(
      error instanceof Error ? error.message : "未能完成操作，请检查本地引擎。",
    );
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        welcoming ||
        modal ||
        e.isComposing ||
        (e.target as Element)?.matches("input,textarea,select")
      )
        return;
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        t.toggle();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo(!e.shiftKey);
      }
      if (e.key === "Escape") {
        setDrawer(false);
        setRail(false);
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  async function create() {
    setMessage("");
    setBusy(true);
    try {
      if (cloud) {
        const generated = await generateSong(text.trim(), key.trim());
        add(readProject(generated));
      } else add(draft(text, genre));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  async function read(file?: File) {
    if (!file) return;
    try {
      if (file.size > 512 * 1024) throw Error("文件超过 512 KB，请分段导入。");
      const data = await file.text();
      if (/\.(json|songforge)$/i.test(file.name)) {
        add(readProject(JSON.parse(data)));
        return;
      }
      if (data.length > 2000) throw Error("灵感文字请控制在 2,000 字以内。");
      setText(data);
      setCloud(false);
      setMessage("");
    } catch (e) {
      fail(e);
    }
  }
  const isDesktop = !!window.__TAURI__;
  const web = !isDesktop && !import.meta.env.DEV;
  const artwork = isDesktop ? "landscape" : "banner";
  const name = p.title || "未命名";
  const toggleMode = (on: boolean) => {
    setPractice(on);
    setRail(false);
    if (on) {
      setView(1);
      if (innerWidth <= 1080) setDrawer(true);
    } else {
      setView(0);
      setDrawer(false);
      t.setLoop(false);
      t.setSpeed(1);
    }
  };
  if (welcoming)
    return (
      <Welcome
        onFinish={(song) => {
          finishWelcome();
          setWelcoming(false);
          if (song) add(song);
        }}
      />
    );
  return (
    <div
      className={
        "studio " +
        (light ? "light " : "") +
        (rail ? "showRail " : "") +
        (drawer ? "showDrawer" : "")
      }
    >
      {(drawer || rail) && (
        <button
          className="backdrop"
          aria-label="关闭面板"
          onClick={() => {
            setDrawer(false);
            setRail(false);
          }}
        />
      )}
      <nav>
        <div className="brand">
          <img
            loading="lazy"
            src={`${import.meta.env.BASE_URL}brand.png`}
            alt=""
          />
          SongForge
        </div>
        <button className="primary new" onClick={() => open("新建作品")}>
          <Plus />
          新建作品
        </button>
        <button
          onClick={() => toggleMode(false)}
          className={!practice ? "navActive" : ""}
        >
          <AudioLines />
          创作室
        </button>
        <button onClick={() => open("灵感库")}>
          <Lightbulb />
          灵感库
        </button>
        <button
          onClick={() => toggleMode(true)}
          className={practice ? "navActive" : ""}
        >
          <Headphones />
          练习室
        </button>
        <hr />
        <div className="library">
          <Library />
          我的作品 <small>{songs.length}</small>
        </div>
        <div className="projects">
          {songs.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={item.id === p.id ? "chosen" : ""}
            >
              <img
                loading="lazy"
                src={`${import.meta.env.BASE_URL}cover${item.art}.webp`}
                alt=""
              />
              <span>{item.title || "未命名"}</span>
              {item.id === p.id && <AudioLines />}
            </button>
          ))}
        </div>
        <button className="settings" onClick={() => open("工作台设置")}>
          <Settings2 />
          设置
        </button>
      </nav>
      <header>
        <button
          className="smallNav"
          title="作品列表"
          onClick={() => setRail(true)}
        >
          <PanelLeft />
        </button>
        <span className="modeName">{practice ? "练习室" : "创作室"}</span>
        <strong className="compactBrand">SongForge</strong>
        <ChevronRight />
        <b>{name}</b>
        <span className="spacer" />
        <span className={"storage " + (!saved ? "warn" : "")}>
          <HardDrive />
          {saved
            ? web
              ? "已保存到浏览器"
              : "已保存到本地"
            : "未保存，请导出备份"}
        </span>
        <i />
        <button
          className="smallNav quickNew"
          title="新建作品"
          onClick={() => open("新建作品")}
        >
          <Plus />
        </button>
        <button
          aria-label="撤销"
          disabled={!previous.length}
          onClick={() => undo()}
        >
          <Undo2 />
        </button>
        <button
          aria-label="重做"
          disabled={!next.length}
          onClick={() => undo(false)}
        >
          <Redo2 />
        </button>
        <button
          className="mobile"
          title="打开编配设置"
          onClick={() => setDrawer((v) => !v)}
        >
          <SlidersHorizontal />
        </button>
        <button className="export" onClick={() => open("导出作品")}>
          <Download />
          导出
        </button>
      </header>
      <main ref={pane}>
        <div
          className="art"
          style={{
            backgroundImage: `linear-gradient(90deg,rgba(16,21,24,.65),transparent 75%),url(${import.meta.env.BASE_URL}${artwork}${p.art}.webp)`,
          }}
        >
          <div className="eyebrow">
            <span />
            {p.genre === "folk" ? "民谣" : "流行"} ·{" "}
            {p.id.startsWith("demo") ? "示例作品" : "原创草稿"}
          </div>
          <button
            className="title"
            aria-label="编辑作品信息"
            onClick={() => open("编辑作品")}
          >
            <h1>{name}</h1>
            <Pencil />
          </button>
          <div className="meta">
            <Music2 /> {p.lines[0].chord} 起奏 <i />
            <Metronome /> {p.bpm} BPM <i />
            4/4 拍
          </div>
        </div>
        <Score
          p={p}
          t={t}
          view={view}
          setView={setView}
          edit={edit}
          choose={choose}
        />
      </main>
      <Inspector p={p} t={t} edit={edit} practice={practice} choose={choose} />
      <Dock p={p} t={t} />
      {t.error && (
        <button className="error" onClick={() => t.setError("")}>
          {t.error} ×
        </button>
      )}
      {modal && (
        <dialog
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) open("");
          }}
        >
          <div className="dialogTitle">
            <h2>{modal}</h2>
            <button aria-label="关闭" disabled={busy} onClick={() => open("")}>
              <X />
            </button>
          </div>
          {modal === "新建作品" && (
            <>
              <div className="label">
                写几句歌词，或记下一个画面
                <label className="file">
                  <FileUp />
                  导入文件
                  <input
                    type="file"
                    accept=".txt,.md,.markdown,.songforge,.json"
                    disabled={busy}
                    onChange={(e) => {
                      void read(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <textarea
                aria-label="灵感原文"
                autoFocus
                rows={6}
                disabled={busy}
                maxLength={2000}
                placeholder="晚风翻过了山岭，轻轻落在我掌心…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <small>
                支持 TXT、Markdown、SongForge 工程和旧版 JSON · {text.length}
                /2000
              </small>
              {web ? (
                <div className="label">选择伴奏</div>
              ) : (
                <>
                  <div className="label">创作方式</div>
                  <div className="segment">
                    <button
                      disabled={busy}
                      className={!cloud ? "on" : ""}
                      onClick={() => setCloud(false)}
                    >
                      <NotebookPen />
                      保留原词
                    </button>
                    <button
                      disabled={busy}
                      className={cloud ? "on" : ""}
                      onClick={() => setCloud(true)}
                    >
                      <Sparkles />
                      DeepSeek 写词
                    </button>
                  </div>
                </>
              )}
              {cloud ? (
                <>
                  <p>
                    点击生成后，会把上方文字发送给 DeepSeek 分析和写词，使用你的
                    API 额度。
                    {isDesktop ? "" : "开发版使用本地服务配置的密钥。"}
                  </p>
                  {isDesktop && (
                    <input
                      type="password"
                      maxLength={512}
                      disabled={busy}
                      placeholder="DeepSeek API Key · 仅本次打开有效"
                      autoComplete="off"
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                    />
                  )}
                </>
              ) : (
                <>
                  <p>
                    本地按标点分句，每小节最多 8 个字符，自动配和弦与旋律。
                    {web
                      ? "原文和作品仅保存在当前浏览器，请及时导出备份。"
                      : "原文保留在灵感库。"}
                  </p>
                  <div className="segment">
                    <button
                      className={genre === "folk" ? "on" : ""}
                      onClick={() => setGenre("folk")}
                    >
                      民谣 · 分解
                    </button>
                    <button
                      className={genre === "pop" ? "on" : ""}
                      onClick={() => setGenre("pop")}
                    >
                      流行 · 扫弦
                    </button>
                  </div>
                </>
              )}
              <button
                className="primary wide"
                disabled={
                  busy ||
                  !text.trim() ||
                  (cloud &&
                    (text.trim().length < 2 || (isDesktop && !key.trim())))
                }
                onClick={create}
              >
                {busy
                  ? "正在分析和写词…"
                  : cloud
                    ? "发送并生成弹唱谱"
                    : "生成弹唱谱"}
              </button>
            </>
          )}
          {modal === "导出作品" && (
            <>
              <p>
                《{name}》 · {p.lines.length} 小节 · {p.bpm} BPM
              </p>
              <button
                className="option"
                onClick={() => {
                  download(
                    name + ".songforge",
                    JSON.stringify(encode(p), null, 2),
                  );
                  open("");
                }}
              >
                <FileJson />
                <div>
                  SongForge 工程
                  <small>含灵感原文、歌词、和弦与编配，可再次导入</small>
                </div>
                <Download />
              </button>
              <button
                className="option"
                onClick={() => {
                  download(name + ".mid", toMidi(t.bars, p.bpm));
                  open("");
                }}
              >
                <FileMusic />
                <div>
                  标准 MIDI<small>吉他与旋律双轨 · 全曲原速，不含节拍器</small>
                </div>
                <Download />
              </button>
            </>
          )}
          {modal === "编辑作品" && (
            <>
              <div className="label">歌名</div>
              <input
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="label">封面</div>
              <div className="covers">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    aria-label={`封面 ${i + 1}`}
                    onClick={() => setArt(i)}
                    className={art === i ? "on" : ""}
                  >
                    <img
                      alt=""
                      src={`${import.meta.env.BASE_URL}${artwork}${i}.webp`}
                    />
                  </button>
                ))}
              </div>
              <div className="label">灵感原文</div>
              <textarea
                rows={3}
                value={source}
                maxLength={2000}
                onChange={(e) => setSource(e.target.value)}
              />
              <div className="actions">
                <button
                  disabled={songs.length < 2}
                  onClick={() => open("删除作品")}
                >
                  <Trash2 />
                  删除作品
                </button>
                <button
                  className="primary"
                  disabled={!title.trim()}
                  onClick={() => {
                    edit({ title: title.trim(), art, source });
                    open("");
                  }}
                >
                  <Check />
                  保存
                </button>
              </div>
            </>
          )}
          {modal === "删除作品" && (
            <>
              <p>
                从这台设备的作品列表移除《{name}
                》？无法撤销。已导出的文件
                {isDesktop && "和云端写词时保存在本机的原始 JSON"}不会删除。
              </p>
              <button
                className="primary wide"
                onClick={() => {
                  const remaining = songs.filter((s) => s.id !== p.id);
                  setSongs(remaining);
                  go(remaining[0].id);
                }}
              >
                确认移除
              </button>
            </>
          )}
          {modal === "灵感库" && (
            <>
              <p>每首作品的原文都留在这里。选择一段，另写一首。</p>
              {songs.map((s) => (
                <button
                  key={s.id}
                  className="option"
                  onClick={() => {
                    setText(s.source);
                    setGenre(s.genre);
                    open("新建作品");
                  }}
                >
                  <Lightbulb />
                  <div>
                    {s.title}
                    <small>{s.source || "暂无原文"}</small>
                  </div>
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
          {modal === "工作台设置" && (
            <>
              {!isDesktop && (
                <button className="option" onClick={showWelcome}>
                  <Lightbulb />
                  我们的理念与使用引导
                  <ChevronRight />
                </button>
              )}
              {import.meta.env.MODE === "web" && !isDesktop && (
                <OfflineStatus />
              )}
              <div className="label">外观</div>
              <div className="segment">
                <button
                  className={!light ? "on" : ""}
                  onClick={() => setLight(false)}
                >
                  <Moon />
                  深色
                </button>
                <button
                  className={light ? "on" : ""}
                  onClick={() => setLight(true)}
                >
                  <Sun />
                  浅色
                </button>
              </div>
              <div className="label">DeepSeek · 可选</div>
              {isDesktop ? (
                <>
                  <input
                    type="password"
                    disabled={busy}
                    maxLength={512}
                    value={key}
                    placeholder="API Key"
                    autoComplete="off"
                    onChange={(e) => {
                      setKey(e.target.value);
                      setMessage("");
                    }}
                  />
                  <p>密钥只在当前窗口使用，关闭后清除。查询余额不发送歌词。</p>
                  <div className="actions">
                    <button
                      disabled={busy}
                      onClick={() => {
                        setKey("");
                        setMessage("");
                      }}
                    >
                      清除密钥
                    </button>
                    <button
                      className="primary"
                      disabled={!key.trim() || busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const { balance } = await getQuota(key.trim());
                          setMessage(
                            `账户余额：${balance}${balance <= 0 ? "，请充值后使用。" : ""}`,
                          );
                        } catch (e) {
                          fail(e);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {busy ? "正在查询…" : "查询余额"}
                    </button>
                  </div>
                </>
              ) : (
                <p>
                  DeepSeek
                  写词仅在桌面版提供。网页版可直接编配、练习和导出，无需密钥。
                </p>
              )}
              <hr />
              <p>
                SongForge 0.2 · {isDesktop ? "Windows 预览版" : "网页版"}
                <br />
                {isDesktop
                  ? "作品保存在本地，请定期导出工程备份。"
                  : "作品只保存在当前浏览器。清除网站数据或换设备前，请导出 SongForge 工程。"}
                试听使用合成吉他与导唱旋律，不含合成人声。
              </p>
            </>
          )}
          {modal === "更换和弦" && (
            <>
              <p>
                第 {line + 1} 小节 · {p.lines[line].text}
              </p>
              <div className="picker">
                {Object.keys(shapes)
                  .filter((k) => !k.includes("b"))
                  .map((c) => (
                    <button
                      key={c}
                      className={c === p.lines[line].chord ? "on" : ""}
                      onClick={() => {
                        edit({
                          lines: p.lines.map((l, i) =>
                            i === line ? { ...l, chord: c } : l,
                          ),
                        });
                        t.seek(line * 4);
                        open("");
                      }}
                    >
                      {c}
                      <Chord name={c} />
                    </button>
                  ))}
              </div>
            </>
          )}
          {message && (
            <p role="alert" className="lit">
              {message}
            </p>
          )}
        </dialog>
      )}
    </div>
  );
}
