export type Pattern = "pick" | "strum" | "bass";
export interface MelodyNote {
  pitch: number;
  start: number;
  duration: number;
}
export interface Bar {
  chord: string;
  melody: MelodyNote[];
  tab: number[][];
}

// Standard tuning, bass to treble. TAB rows use the reverse order.
export const tuning = [40, 45, 50, 55, 59, 64] as const;
export const beatsPerBar = 4;
export const slotsPerBar = 8;
const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const flats: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
};

export const shapes: Record<string, number[]> = Object.create(null);
for (const [root, name] of names.entries()) {
  const e = (root + 8) % 12;
  const a = (root + 3) % 12;
  const low = e <= a;
  shapes[name] = low
    ? [e, e + 2, e + 2, e + 1, e, e]
    : [-1, a, a + 2, a + 2, a + 2, a];
  shapes[`${name}m`] = low
    ? [e, e + 2, e + 2, e, e, e]
    : [-1, a, a + 2, a + 2, a + 1, a];
  shapes[`${name}7`] = low
    ? [e, e + 2, e, e + 1, e, e]
    : [-1, a, a + 2, a, a + 2, a];
}
Object.assign(shapes, {
  C: [-1, 3, 2, 0, 1, 0],
  D: [-1, -1, 0, 2, 3, 2],
  G: [3, 2, 0, 0, 0, 3],
  Dm: [-1, -1, 0, 2, 3, 1],
  C7: [-1, 3, 2, 3, 1, 0],
  D7: [-1, -1, 0, 2, 1, 2],
  G7: [3, 2, 0, 0, 0, 1],
  B7: [-1, 2, 1, 2, 0, 2],
  Cmaj7: [-1, 3, 2, 0, 0, 0],
  Fmaj7: [-1, -1, 3, 2, 1, 0],
  "G/B": [-1, 2, 0, 0, 0, 3],
  Am7: [-1, 0, 2, 0, 1, 0],
  Cadd9: [-1, 3, 2, 0, 3, 3],
  Dsus4: [-1, -1, 0, 2, 3, 3],
  Em7: [0, 2, 2, 0, 3, 0],
});
for (const [flat, sharp] of Object.entries(flats)) {
  for (const suffix of ["", "m", "7"])
    shapes[flat + suffix] = [...shapes[sharp + suffix]];
}

function guitarTab(shape: number[], pattern: Pattern): number[][] {
  const tab = tuning.map(() => Array<number>(slotsPerBar).fill(-1));
  const live = shape.flatMap((fret, string) => (fret < 0 ? [] : [string]));
  const [low, alternate] = live;
  const [top, middle, inner] = live.slice(-3).reverse();
  const slots =
    pattern === "strum"
      ? [
          live,
          [],
          live,
          [top, middle, inner],
          live,
          [],
          live,
          [top, middle, inner],
        ]
      : pattern === "bass"
        ? [
            [low, middle],
            [top],
            [alternate],
            [middle],
            [alternate, top],
            [inner],
            [low],
            [middle],
          ]
        : [[low], [inner], [middle], [top], [low], [middle], [inner], [top]];
  slots.forEach((strings, slot) => {
    for (const string of strings) tab[5 - string][slot] = shape[string];
  });
  return tab;
}

// Attacks in eighth-note slots. Sparser lines leave space instead of stretching to eight notes.
const rhythms = [
  [0],
  [0, 4],
  [0, 2, 5],
  [0, 2, 4, 6],
  [0, 2, 3, 4, 6],
  [0, 1, 2, 4, 5, 6],
  [0, 1, 2, 3, 4, 5, 6],
  [0, 1, 2, 3, 4, 5, 6, 7],
];
const contours = [
  [0, 3, 2, -3],
  [0, -2, 3, 2],
  [0, 2, -3, -2],
];

function sing(
  text: string,
  chord: string,
  shape: number[],
  previous: number,
  cadence: boolean,
): MelodyNote[] {
  const glyphs = Array.from(text.normalize("NFC")).filter((c) =>
    /[\p{L}\p{N}\p{S}]/u.test(c),
  );
  if (!glyphs.length) return [];
  const latin = glyphs.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  const size = Math.min(8, Math.ceil(glyphs.length - latin + latin / 4));
  const rhythm = rhythms[size - 1];
  const contour = contours[glyphs[0].codePointAt(0)! % contours.length];
  const key = chord.match(/^[A-G][#b]?/)?.[0] ?? "C";
  const root = names.indexOf(flats[key] ?? key);
  const tones = new Set(
    shape.flatMap((fret, i) => (fret < 0 ? [] : [(tuning[i] + fret) % 12])),
  );
  return rhythm.map((slot, i) => {
    const last = i === size - 1;
    const glyph =
      glyphs[Math.floor((i * glyphs.length) / size)].codePointAt(0)!;
    const step = contour[i % contour.length] + (i === 0 ? 0 : (glyph % 3) - 1);
    const target = Math.max(60, Math.min(74, previous + step));
    let best = Infinity;
    let pitch = previous;
    for (let p = 57; p <= 77; p++) {
      const pc = p % 12;
      const passing = slot % 2 === 1 && !last && pc === (root + 2) % 12;
      if (!tones.has(pc) && !passing) continue;
      if (last && cadence && pc !== root) continue;
      const distance = Math.abs(p - previous);
      const score =
        Math.abs(p - target) +
        Math.abs(p - 67) * 0.16 +
        (distance > 7 && i > 0 ? 20 : 0) +
        (p === previous && i > 0 ? 1.4 : 0) +
        (passing ? 0.8 : 0);
      if (score < best) {
        best = score;
        pitch = p;
      }
    }
    previous = pitch;
    const start = slot / 2;
    const space = (rhythm[i + 1] ?? slotsPerBar) / 2 - start;
    const duration = space * (last && cadence ? 0.9 : last ? 0.65 : 0.82);
    return { pitch, start, duration };
  });
}

export function arrange(
  lines: { text: string; chord: string }[],
  pattern: Pattern,
): Bar[] {
  let previous = 67;
  return lines.map(({ text, chord }, i) => {
    const voicing = shapes[chord] ? chord : "C";
    const shape = shapes[voicing];
    const cadence =
      i === lines.length - 1 || /[.!?。！？][\s"'”’」』]*$/u.test(text);
    const melody = sing(text, voicing, shape, previous, cadence);
    previous = melody[melody.length - 1]?.pitch ?? previous;
    return { chord, melody, tab: guitarTab(shape, pattern) };
  });
}
