import { beatsPerBar, type Bar } from "./arrange";
import { guitarEvents, melodyEvents, tempo, type NoteEvent } from "./events";

export interface PlayerOptions {
  bpm: number;
  from: number;
  to: number;
  loop: boolean;
  melody: boolean;
  guitar: boolean;
  click: boolean;
  onProgress: (beat: number) => void;
  onEnd: () => void;
}

type Voice = "guitar" | "melody" | "click";
type Attack = NoteEvent & { voice: Voice };
type Session = { ctx: AudioContext; timer?: ReturnType<typeof setInterval> };
const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

function pluck(ctx: AudioContext, pitch: number): AudioBuffer {
  const rate = ctx.sampleRate;
  // Average successive delayed samples for string damping; compensate its half-sample phase lag.
  const period = Math.max(2, rate / hz(pitch) - 0.5);
  const delay = Math.floor(period);
  const fraction = period - delay;
  const buffer = ctx.createBuffer(1, Math.ceil(2 * rate), rate);
  const signal = buffer.getChannelData(0);
  let seed = Math.imul(pitch + 1, 0x9e3779b9);
  let color = 0;
  for (let i = 0; i < delay + 2; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    color = 0.65 * color + 0.35 * ((seed >>> 0) / 0x80000000 - 1);
    signal[i] = color;
  }
  for (let i = delay + 2; i < signal.length; i++) {
    const a = signal[i - delay],
      b = signal[i - delay - 1],
      c = signal[i - delay - 2];
    signal[i] = (0.994 * ((a + b) * (1 - fraction) + (b + c) * fraction)) / 2;
  }
  // Remove DC and taper the stored tail; the voice envelope handles earlier note-offs.
  let dc = 0;
  for (let i = 0; i < signal.length; i++) {
    dc += (signal[i] - dc) * (1 - Math.exp(-100 / rate));
    signal[i] =
      (signal[i] - dc) * Math.min(1, (signal.length - i) / (rate * 0.06));
  }
  return buffer;
}

function play(
  ctx: AudioContext,
  output: AudioNode,
  samples: Map<number, AudioBuffer>,
  event: Attack,
  at: number,
  length: number,
) {
  if (length <= 0) return;
  const envelope = ctx.createGain();
  const peak =
    (event.velocity / 127) *
    (event.voice === "guitar" ? 0.32 : event.voice === "melody" ? 0.13 : 0.1);
  const rise = Math.min(length / 3, event.voice === "melody" ? 0.026 : 0.004);
  const release = Math.min(
    length / 2,
    event.voice === "melody" ? 0.085 : 0.025,
  );
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(peak, at + rise);
  envelope.gain.linearRampToValueAtTime(peak * 0.78, at + length - release);
  envelope.gain.linearRampToValueAtTime(0, at + length);
  envelope.connect(output);
  let source: AudioScheduledSourceNode;
  if (event.voice === "guitar") {
    const node = ctx.createBufferSource();
    let sample = samples.get(event.pitch);
    if (!sample) {
      sample = pluck(ctx, event.pitch);
      if (samples.size >= 24) samples.delete(samples.keys().next().value!);
      samples.set(event.pitch, sample);
    }
    node.buffer = sample;
    source = node;
  } else {
    const oscillator = ctx.createOscillator();
    oscillator.type = event.voice === "melody" ? "sine" : "triangle";
    oscillator.frequency.value = hz(event.pitch);
    source = oscillator;
  }
  source.connect(envelope);
  source.onended = () => {
    source.disconnect();
    envelope.disconnect();
  };
  source.start(at);
  source.stop(at + length);
}

export class Player {
  private session?: Session;

  async start(bars: Bar[], opts: PlayerOptions): Promise<void> {
    this.stop();
    const total = bars.length * beatsPerBar;
    const clamp = (beat: number, fallback: number) =>
      Number.isNaN(beat) ? fallback : Math.min(total, Math.max(0, beat));
    const from = clamp(opts.from, 0),
      to = clamp(opts.to, total);
    if (to <= from) {
      opts.onProgress(from);
      opts.onEnd();
      return;
    }
    const Ctx =
      globalThis.AudioContext ??
      (
        globalThis as typeof globalThis & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;
    if (!Ctx)
      throw new Error("Web Audio is not available in this environment.");
    const ctx = new Ctx();
    const session: Session = { ctx };
    this.session = session;
    try {
      await ctx.resume();
      if (this.session !== session) return;
      const events: Attack[] = [];
      for (const [voice, notes] of [
        ["guitar", opts.guitar ? guitarEvents(bars) : []],
        ["melody", opts.melody ? melodyEvents(bars) : []],
      ] as const) {
        for (const note of notes)
          if (note.start >= from && note.start < to)
            events.push({ ...note, voice });
      }
      if (opts.click)
        for (let beat = Math.ceil(from); beat < to; beat++) {
          const downbeat = beat % beatsPerBar === 0;
          events.push({
            voice: "click",
            pitch: downbeat ? 90 : 83,
            start: beat,
            duration: 0.1,
            velocity: downbeat ? 88 : 66,
          });
        }
      events.sort((a, b) => a.start - b.start);
      const samples = new Map<number, AudioBuffer>();
      const output = ctx.createDynamicsCompressor();
      output.threshold.value = -8;
      output.ratio.value = 4;
      output.connect(ctx.destination);
      const seconds = 60 / tempo(opts.bpm);
      const length = (to - from) * seconds;
      const origin = ctx.currentTime + 0.04;
      let cycle = 0,
        cursor = 0;
      const tick = () => {
        if (this.session !== session) return;
        const now = ctx.currentTime;
        const elapsed = Math.max(0, now - origin);
        if (!opts.loop && elapsed >= length) {
          opts.onProgress(to);
          if (this.session !== session) return;
          this.stop();
          opts.onEnd();
          return;
        }
        // Queue against the audio clock, not interval ticks. After throttling, skip stale attacks.
        const liveCycle = opts.loop ? Math.floor(elapsed / length) : 0;
        if (cycle < liveCycle) {
          cycle = liveCycle;
          cursor = 0;
        }
        if (events.length) {
          const horizon = now + Math.min(0.1, length * 2 + 0.04);
          while (opts.loop || cycle === 0) {
            const event = events[cursor];
            const at = origin + cycle * length + (event.start - from) * seconds;
            if (at > horizon) break;
            if (at >= now - 0.008) {
              const begin = Math.max(at, now);
              const duration = Math.min(
                event.duration * seconds,
                (to - event.start) * seconds,
                event.voice === "click"
                  ? 0.045
                  : event.voice === "guitar"
                    ? 1.95
                    : Infinity,
              );
              play(ctx, output, samples, event, begin, duration - (begin - at));
            }
            if (++cursor === events.length) {
              cursor = 0;
              cycle++;
            }
          }
        }
        opts.onProgress(
          from + (opts.loop ? elapsed % length : elapsed) / seconds,
        );
      };
      tick();
      if (this.session === session) session.timer = setInterval(tick, 20);
    } catch (error) {
      if (this.session !== session) return;
      this.stop();
      throw error;
    }
  }

  stop(): void {
    const session = this.session;
    if (!session) return;
    this.session = undefined;
    if (session.timer !== undefined) clearInterval(session.timer);
    void session.ctx.close().catch(() => {});
  }
}
