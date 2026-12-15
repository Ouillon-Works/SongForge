import { describe, expect, it } from "vitest";
import { arrange, toMidi, type Bar } from "./index";

// Independent reader for the SMF subset we generate. Delta times are decoded, not guessed from byte positions.
function read(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = new TextDecoder();
  expect(chunks.decode(bytes.slice(0, 4))).toBe("MThd");
  expect(view.getUint32(4)).toBe(6);
  expect(view.getUint16(8)).toBe(1);
  const ppq = view.getUint16(12);
  const tracks = [];
  let p = 14;
  const vlq = () => {
    let value = 0;
    let byte: number;
    do {
      byte = bytes[p++];
      value = value * 128 + (byte & 127);
    } while (byte & 128);
    return value;
  };
  for (let i = 0; i < view.getUint16(10); i++) {
    expect(chunks.decode(bytes.slice(p, p + 4))).toBe("MTrk");
    const end = p + 8 + view.getUint32(p + 4);
    p += 8;
    let tick = 0;
    const events: { tick: number; status: number; data: number[] }[] = [];
    while (p < end) {
      tick += vlq();
      const status = bytes[p++];
      if (status === 0xff) {
        const type = bytes[p++];
        const length = vlq();
        events.push({
          tick,
          status,
          data: [type, ...bytes.slice(p, p + length)],
        });
        p += length;
      } else {
        const length = status >> 4 === 12 ? 1 : 2;
        events.push({ tick, status, data: [...bytes.slice(p, p + length)] });
        p += length;
      }
    }
    expect(p).toBe(end);
    tracks.push(events);
  }
  expect(p).toBe(bytes.length);
  return { ppq, tracks };
}

describe("toMidi", () => {
  it("writes two tracks with tempo, tuning, polyphony and absolute timing across bars", () => {
    const bars = arrange(
      [
        { text: "", chord: "G/B" },
        { text: "Go", chord: "C" },
      ],
      "bass",
    );
    const bytes = toMidi(bars, 100);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes).toEqual(toMidi(bars, 100));
    const { ppq, tracks } = read(bytes);
    const [melody, guitar] = tracks;
    expect(tracks).toHaveLength(2);
    expect(melody).toContainEqual({
      tick: 0,
      status: 0xff,
      data: [0x51, 0x09, 0x27, 0xc0],
    });
    const on = (events: typeof melody, channel: number, tick: number) =>
      events
        .filter((e) => e.status === 0x90 + channel && e.tick === tick)
        .map((e) => e.data[0]);
    expect(on(melody, 0, 0)).toEqual([]);
    expect(on(melody, 0, 4 * ppq)).toEqual([bars[1].melody[0].pitch]);
    expect(on(guitar, 1, 0).sort((a, b) => a - b)).toEqual([47, 59]);
    expect(on(guitar, 1, ppq / 2)).toEqual([67]);
    for (const track of tracks) {
      expect(track.at(-1)).toEqual({
        tick: 8 * ppq,
        status: 0xff,
        data: [0x2f],
      });
      const active = new Set<number>();
      for (const { status, data } of track) {
        if (status >> 4 === 9) {
          expect(active.has(data[0])).toBe(false);
          active.add(data[0]);
        }
        if (status >> 4 === 8) expect(active.delete(data[0])).toBe(true);
      }
      expect(active.size).toBe(0);
    }
  });

  it("orders consecutive off/on events for the same pitch and safely exports empty input", () => {
    const tab = Array.from({ length: 6 }, () => Array<number>(8).fill(-1));
    const bars: Bar[] = [
      {
        chord: "C",
        tab,
        melody: [
          { pitch: 60, start: 0, duration: 1 },
          { pitch: 60, start: 1, duration: 1 },
        ],
      },
    ];
    const { ppq, tracks } = read(toMidi(bars, 120));
    expect(
      tracks[0].filter((e) => e.tick === ppq).map((e) => e.status),
    ).toEqual([0x80, 0x90]);
    expect(
      read(toMidi([], NaN)).tracks.every((t) => t.at(-1)?.tick === 0),
    ).toBe(true);
  });

  it("rakes full strums low to high and treble upstrokes high to low inside their slots", () => {
    const { ppq, tracks } = read(
      toMidi(arrange([{ text: "", chord: "C" }], "strum"), 120),
    );
    const notes = tracks[1].filter((e) => e.status === 0x91);
    expect(notes.filter((e) => e.tick < ppq / 2).map((e) => e.data[0])).toEqual(
      [48, 52, 55, 60, 64],
    );
    expect(
      notes
        .filter((e) => e.tick >= 1.5 * ppq && e.tick < 2 * ppq)
        .map((e) => e.data[0]),
    ).toEqual([64, 60, 55]);
  });
});
