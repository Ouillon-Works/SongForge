import {
  beatsPerBar,
  slotsPerBar,
  tuning,
  type Bar,
  type MelodyNote,
} from "./arrange";

export interface NoteEvent extends MelodyNote {
  velocity: number;
}

export function tempo(bpm: number): number {
  return Number.isFinite(bpm) && bpm > 0
    ? Math.max(4, Math.min(1000, bpm))
    : 120;
}

export function melodyEvents(bars: Bar[]): NoteEvent[] {
  return bars
    .flatMap((bar, i) =>
      bar.melody.flatMap((note) => {
        const { pitch, start, duration } = note;
        if (
          !Number.isInteger(pitch) ||
          pitch < 0 ||
          pitch > 127 ||
          !Number.isFinite(start) ||
          start < 0 ||
          start >= beatsPerBar ||
          !Number.isFinite(duration) ||
          duration <= 0
        )
          return [];
        return [
          {
            pitch,
            start: i * beatsPerBar + start,
            duration: Math.min(duration, beatsPerBar - start),
            velocity: start % 1 === 0 ? 77 : 68,
          },
        ];
      }),
    )
    .sort((a, b) => a.start - b.start);
}

export function guitarEvents(bars: Bar[]): NoteEvent[] {
  return bars.flatMap((bar, i) => {
    const events: NoteEvent[] = [];
    const next: (NoteEvent | undefined)[] = [];
    for (let slot = 0; slot < slotsPerBar; slot++) {
      const strings = tuning.flatMap((open, string) => {
        const fret = bar.tab[5 - string]?.[slot];
        return Number.isInteger(fret) && fret >= 0 && open + fret <= 127
          ? [{ string, pitch: open + fret }]
          : [];
      });
      const rake = strings.length >= 3;
      if (rake && slot % 4 === 3) strings.reverse();
      strings.forEach(({ string, pitch }, order) => {
        const offset = slot / 2 + (rake ? order * 0.018 : 0);
        const start = i * beatsPerBar + offset;
        const prior = next[string];
        if (prior)
          prior.duration = Math.min(prior.duration, start - prior.start);
        const event = {
          pitch,
          start,
          duration: Math.min(1.8, beatsPerBar - offset),
          velocity: rake
            ? (slot % 4 === 0 ? 76 : 62) - order * 2
            : string <= 2
              ? 77
              : 68,
        };
        events.push(event);
        next[string] = event;
      });
    }
    return events;
  });
}
