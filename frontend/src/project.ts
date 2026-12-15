import { shapes, type Pattern } from "./music";

export interface Line {
  text: string;
  chord: string;
  section?: string;
}
export interface Project {
  id: string;
  title: string;
  source: string;
  lines: Line[];
  bpm: number;
  pattern: Pattern;
  art: number;
  genre: "folk" | "pop";
}
const labels: Record<string, string> = {
  verse: "主歌",
  chorus: "副歌",
  bridge: "桥段",
  intro: "前奏",
  outro: "尾奏",
};
export const patterns: Record<Pattern, string> = {
  pick: "分解和弦",
  strum: "扫弦",
  bass: "交替低音",
};
export const examples: Project[] = [
  [
    "山风来信",
    "沿着湖岸走，傍晚最后一班渡船，捎来一封没有邮票的信。",
    78,
    "pick",
    "folk",
    "晚风翻过了山岭/轻轻落在我掌心/你说远方的风景/像一封未寄的信/我把想念写进风里/寄给山那边的你/等到月光照亮湖心/我们就慢慢靠近/小船摇着旧光阴/芦苇低声说给我听/岸上亮起一盏灯/像你从前的眼睛/我把想念写进风里/寄给山那边的你/等到月光照亮湖心/我们就慢慢靠近",
    "C G Am Fmaj7 Fmaj7 G Am C C G Am Fmaj7 Fmaj7 G G7 C",
  ],
  [
    "蓝色末班车",
    "最后一班电车上，车窗把整座城折进了我的口袋。",
    94,
    "strum",
    "pop",
    "站台剩一把蓝伞/时钟走得特别慢/车窗叠着两张脸/一张困一张想念/慢一点再慢一点/我还没有说再见/让霓虹留在左肩/让清晨晚点出现",
    "G D Em C Am D D7 G",
  ],
  [
    "苔痕",
    "想起老房子的青石阶，雨停以后，燕子飞得很低。",
    70,
    "bass",
    "folk",
    "雨滴顺着瓦檐走/走过青苔的纹路/我在小院门口等/等一声木门轻扣/燕子飞得那么低/掠过外婆的竹椅/那一夏的薄荷香/还在旧衬衣里",
    "Am Em Fmaj7 C Dm Am E Am",
  ],
].map((row, i) => ({
  id: `demo${i}`,
  title: String(row[0]),
  source: String(row[1]),
  bpm: Number(row[2]),
  pattern: row[3] as Pattern,
  genre: row[4] as Project["genre"],
  art: i,
  lines: String(row[5])
    .split("/")
    .map((text, j) => ({
      text,
      chord: String(row[6]).split(" ")[j],
      section: j % 4 ? undefined : j % 8 ? "副歌" : "主歌",
    })),
}));

export function draft(source: string, genre: Project["genre"]): Project {
  const words = source
    .trim()
    .split(/[，。！？,!?；;、\n]+/u)
    .flatMap((chunk) => chunk.trim().match(/.{1,8}/gu) ?? [])
    .filter((t) => t.trim());
  if (!words.length || words.length > 320)
    throw Error("请写下歌词或灵感，最多支持 320 小节。");
  const calm = /雨|泪|离别|难过|想念|独自/.test(source);
  const pop = genre === "pop";
  const chords = calm
    ? ["Am", "Fmaj7", "C", "G"]
    : pop
      ? ["G", "D", "Em", "C"]
      : ["C", "G", "Am", "Fmaj7"];
  return {
    id: crypto.randomUUID(),
    title: words[0],
    source,
    genre,
    art: calm ? 1 : pop ? 2 : 0,
    bpm: calm ? 72 : pop ? 100 : 80,
    pattern: pop ? "strum" : "pick",
    lines: words.map((text, i) => ({
      text,
      chord: chords[i % 4],
      section: i % 4 ? undefined : i % 8 ? "副歌" : "主歌",
    })),
  };
}

export function encode(p: Project) {
  return { format: "songforge", version: 1, ...p };
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("工程格式不正确");
  return value as Record<string, unknown>;
}
function string(value: unknown, max = 2000) {
  if (typeof value !== "string" || value.length > max)
    throw Error("文本无效或过长");
  return value;
}
export function readProject(input: unknown, keepId = false): Project {
  const raw = object(input);
  const legacy = Array.isArray(raw.sections) && raw.version === undefined;
  if (!legacy && (raw.version !== 1 || raw.format !== "songforge"))
    throw Error("无法读取此工程版本");
  const music = legacy ? object(raw.music) : raw;
  const bpm = music.bpm;
  const list = legacy
    ? (raw.sections as unknown[]).flatMap((s) => {
        const section = object(s);
        if (!Array.isArray(section.lines)) throw Error("段落无效");
        return section.lines.map((l, i) => ({
          ...object(l),
          section: i ? undefined : (labels[String(section.type)] ?? "主歌"),
        }));
      })
    : raw.lines;
  if (
    !Array.isArray(list) ||
    !list.length ||
    list.length > 320 ||
    !Number.isInteger(bpm) ||
    Number(bpm) < 40 ||
    Number(bpm) > 180
  )
    throw Error("请检查小节数和速度");
  const lines = list.map((entry) => {
    const l = object(entry);
    const chord = string(l.chord, 12);
    if (!shapes[chord]) throw Error(`不支持的和弦：${chord}`);
    return {
      text: string(l.text, 120),
      chord,
      section: l.section ? string(l.section, 16) : undefined,
    };
  });
  lines[0].section ||= "主歌";
  const pattern = raw.pattern;
  return {
    id: keepId ? string(raw.id, 80) : crypto.randomUUID(),
    title: string(raw.title, 100),
    source: string(legacy ? raw.inspiration_text : raw.source),
    bpm: Number(bpm),
    lines,
    genre: (legacy ? music.style : raw.genre) === "pop" ? "pop" : "folk",
    art: raw.art === 1 || raw.art === 2 ? raw.art : 0,
    pattern: pattern === "bass" || pattern === "strum" ? pattern : "pick",
  };
}
export function download(name: string, content: string | Uint8Array) {
  const a = document.createElement("a");
  a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  a.href = URL.createObjectURL(
    new Blob(
      [typeof content === "string" ? content : new Uint8Array(content)],
      { type: typeof content === "string" ? "application/json" : "audio/midi" },
    ),
  );
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
