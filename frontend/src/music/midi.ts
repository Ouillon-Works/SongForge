import { beatsPerBar, type Bar } from "./arrange";
import { guitarEvents, melodyEvents, tempo, type NoteEvent } from "./events";

const ppq = 480;
const ascii = (s: string) => Array.from(s, (char) => char.charCodeAt(0));
const u32 = (n: number) => [
  n >>> 24,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
];
function vlq(n: number): number[] {
  const bytes = [n & 127];
  while ((n = Math.floor(n / 128)) > 0) bytes.unshift((n & 127) | 128);
  return bytes;
}

function track(
  notes: NoteEvent[],
  channel: number,
  program: number,
  end: number,
  bpm?: number,
) {
  const bytes: number[] = [];
  if (bpm !== undefined) {
    const micros = Math.round(60_000_000 / tempo(bpm));
    bytes.push(
      0,
      0xff,
      0x51,
      3,
      micros >> 16,
      (micros >> 8) & 255,
      micros & 255,
    );
    bytes.push(0, 0xff, 0x58, 4, 4, 2, 24, 8); // 4/4
  }
  bytes.push(0, 0xc0 | channel, program);
  const tickNotes = new Map<
    number,
    { start: number; end: number; velocity: number }[]
  >();
  for (const note of notes) {
    const start = Math.round(note.start * ppq);
    if (start >= end) continue;
    const stop = Math.min(
      end,
      Math.max(start + 1, Math.round((note.start + note.duration) * ppq)),
    );
    const list = tickNotes.get(note.pitch) ?? [];
    const prior = list[list.length - 1];
    if (prior?.start === start) {
      prior.end = Math.max(prior.end, stop);
      prior.velocity = Math.max(prior.velocity, note.velocity);
    } else {
      // MIDI cannot distinguish two strings sounding the same pitch on one channel.
      if (prior) prior.end = Math.min(prior.end, start);
      list.push({ start, end: stop, velocity: note.velocity });
      tickNotes.set(note.pitch, list);
    }
  }
  const events = Array.from(tickNotes)
    .flatMap(([pitch, list]) =>
      list.flatMap((note) => [
        { tick: note.start, pitch, velocity: note.velocity },
        { tick: note.end, pitch, velocity: 0 },
      ]),
    )
    .sort(
      (a, b) =>
        a.tick - b.tick || Number(a.velocity !== 0) - Number(b.velocity !== 0),
    );
  let cursor = 0;
  for (const event of events) {
    bytes.push(
      ...vlq(event.tick - cursor),
      (event.velocity ? 0x90 : 0x80) | channel,
      event.pitch,
      event.velocity,
    );
    cursor = event.tick;
  }
  bytes.push(...vlq(end - cursor), 0xff, 0x2f, 0);
  return bytes;
}

export function toMidi(bars: Bar[], bpm: number): Uint8Array {
  const end = beatsPerBar * ppq * bars.length;
  const tracks = [
    track(melodyEvents(bars), 0, 11, end, bpm),
    track(guitarEvents(bars), 1, 24, end),
  ];
  const header = [
    ...ascii("MThd"),
    ...u32(6),
    0,
    1,
    0,
    tracks.length,
    ppq >> 8,
    ppq & 255,
  ];
  const bytes = new Uint8Array(
    header.length + tracks.reduce((size, t) => size + t.length + 8, 0),
  );
  bytes.set(header);
  let pos = header.length;
  for (const data of tracks) {
    bytes.set([...ascii("MTrk"), ...u32(data.length)], pos);
    bytes.set(data, pos + 8);
    pos += data.length + 8;
  }
  return bytes;
}
