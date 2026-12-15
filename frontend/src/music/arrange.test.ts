import { describe, expect, it } from "vitest";
import { arrange, shapes, type Pattern } from "./index";

const strings = [40, 45, 50, 55, 59, 64];
const lines = [
  { text: "A new day breaks.", chord: "C" },
  { text: "风吹过山谷，月亮照着河流，我们一路唱到天亮。", chord: "G/B" },
  { text: "  …  ", chord: "Am" },
  { text: "Home", chord: "C" },
];

function attacks(tab: number[][], slot: number) {
  return tab.flatMap((row, string) => (row[slot] < 0 ? [] : [string]));
}

describe("arrange", () => {
  it("has playable open, movable, extension and slash chord voicings", () => {
    const examples: Record<string, number[]> = {
      C: [0, 4, 7],
      D: [2, 6, 9],
      E: [4, 8, 11],
      F: [0, 5, 9],
      G: [2, 7, 11],
      A: [1, 4, 9],
      B: [3, 6, 11],
      Am: [0, 4, 9],
      Bm: [2, 6, 11],
      Dm: [2, 5, 9],
      Em: [4, 7, 11],
      Cmaj7: [0, 4, 7, 11],
      Fmaj7: [0, 4, 5, 9],
      "G/B": [2, 7, 11],
      Am7: [0, 4, 7, 9],
      Cadd9: [0, 2, 4, 7],
      Dsus4: [2, 7, 9],
      G7: [2, 5, 7, 11],
      Em7: [2, 4, 7, 11],
    };
    for (const [chord, tones] of Object.entries(examples)) {
      const shape = shapes[chord];
      expect(shape, chord).toHaveLength(6);
      expect(
        shape.every(
          (fret) => Number.isInteger(fret) && fret >= -1 && fret <= 12,
        ),
      ).toBe(true);
      const pitches = shape.flatMap((fret, i) =>
        fret < 0 ? [] : [(strings[i] + fret) % 12],
      );
      expect(
        [...new Set(pitches)].sort((a, b) => a - b),
        chord,
      ).toEqual(tones);
      if (chord === "G/B") expect(pitches[0]).toBe(11);
    }
  });

  it.each<Pattern>(["pick", "strum", "bass"])(
    "makes repeatable, bounded bars with %s",
    (pattern) => {
      const bars = arrange(lines, pattern);
      expect(bars).toEqual(arrange(lines, pattern));
      expect(bars.map((bar) => bar.chord)).toEqual(
        lines.map((line) => line.chord),
      );
      expect(bars[2].melody).toEqual([]);
      expect(bars[1].melody.length).toBeGreaterThanOrEqual(4);
      expect(bars[3].melody).toHaveLength(1);
      for (const bar of bars) {
        const shape = shapes[bar.chord];
        expect(bar.tab).toHaveLength(6);
        bar.tab.forEach((row, string) => {
          expect(row).toHaveLength(8);
          for (const fret of row)
            expect([-1, shape[5 - string]]).toContain(fret);
        });
        expect(new Set(bar.melody.map((note) => note.start)).size).toBe(
          bar.melody.length,
        );
        bar.melody.forEach(({ pitch, start, duration }, i) => {
          expect(Number.isInteger(pitch) && pitch >= 55 && pitch <= 79).toBe(
            true,
          );
          expect(start).toBeGreaterThanOrEqual(0);
          expect(start).toBeLessThan(4);
          expect(duration).toBeGreaterThan(0);
          expect(start + duration).toBeLessThanOrEqual(
            bar.melody[i + 1]?.start ?? 4,
          );
          if (i > 0)
            expect(
              Math.abs(pitch - bar.melody[i - 1].pitch),
            ).toBeLessThanOrEqual(7);
        });
      }
      expect(bars[3].melody[0].pitch % 12).toBe(0);
    },
  );

  it("distinguishes a rolling pick, alternating-bass pick, and full/upstroke strum", () => {
    const [line] = lines;
    const tab = (pattern: Pattern) => arrange([line], pattern)[0].tab;
    expect(attacks(tab("pick"), 0)).toEqual([4]);
    expect(attacks(tab("pick"), 4)).toEqual([4]);
    expect(attacks(tab("bass"), 0)).toEqual([1, 4]);
    expect(attacks(tab("bass"), 4)).toEqual([0, 3]);
    expect(attacks(tab("strum"), 0)).toEqual([0, 1, 2, 3, 4]);
    expect(attacks(tab("strum"), 3)).toEqual([0, 1, 2]);
    expect(attacks(tab("strum"), 1)).toEqual([]);
  });

  it("keeps a bar for an unrecognized chord and uses a C accompaniment", () => {
    const [bar] = arrange([{ text: "?", chord: "constructor" }], "pick");
    expect(bar.chord).toBe("constructor");
    expect(bar.tab).toEqual(
      arrange([{ text: "?", chord: "C" }], "pick")[0].tab,
    );
    expect(arrange([], "pick")).toEqual([]);
  });
});
