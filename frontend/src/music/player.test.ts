import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arrange, Player, type Bar } from "./index";

class Parameter {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  linearRampToValueAtTime() {}
}

class Node {
  gain = new Parameter();
  frequency = new Parameter();
  threshold = new Parameter();
  ratio = new Parameter();
  connect() {}
  disconnect() {}
}

class Context {
  static instances: Context[] = [];
  static resume: () => Promise<void> = async () => {};
  readonly sampleRate = 8000;
  readonly destination = new Node();
  readonly startTime = Date.now();
  readonly guitar: { start: number; stop?: number; data: Float32Array }[] = [];
  readonly oscillators: { start: number; stop?: number; frequency: number }[] =
    [];
  closed = false;
  get currentTime() {
    return (Date.now() - this.startTime) / 1000;
  }
  constructor() {
    Context.instances.push(this);
  }
  resume() {
    return Context.resume();
  }
  async close() {
    this.closed = true;
  }
  createGain() {
    return new Node();
  }
  createDynamicsCompressor() {
    return new Node();
  }
  createBuffer(_channels: number, size: number) {
    const data = new Float32Array(size);
    return { getChannelData: () => data };
  }
  createBufferSource() {
    const node = Object.assign(new Node(), {
      buffer: undefined as ReturnType<Context["createBuffer"]> | undefined,
    });
    return Object.assign(node, {
      start: (start: number) =>
        this.guitar.push({ start, data: node.buffer!.getChannelData() }),
      stop: (stop: number) => {
        this.guitar.at(-1)!.stop = stop;
      },
    });
  }
  createOscillator() {
    const node = new Node();
    return Object.assign(node, {
      start: (start: number) =>
        this.oscillators.push({ start, frequency: node.frequency.value }),
      stop: (stop: number) => {
        this.oscillators.at(-1)!.stop = stop;
      },
    });
  }
}

const bars = arrange(
  [
    { text: "A", chord: "C" },
    { text: "B", chord: "G" },
  ],
  "pick",
);
function opts() {
  return {
    bpm: 120,
    from: 0.75,
    to: 1.5,
    loop: false,
    melody: false,
    guitar: true,
    click: false,
    onProgress: vi.fn<(beat: number) => void>(),
    onEnd: vi.fn(),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  Context.instances = [];
  Context.resume = async () => {};
  vi.stubGlobal("AudioContext", Context);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Player", () => {
  it("schedules only attacks in a mid-bar selection, stops voices at the boundary, and ends once", async () => {
    const player = new Player();
    const options = opts();
    await player.start(bars, options);
    expect(options.onProgress).toHaveBeenCalledWith(0.75);
    vi.advanceTimersByTime(500);
    const [ctx] = Context.instances;
    expect(ctx.guitar).toHaveLength(1);
    expect(ctx.guitar[0].start).toBeLessThan(ctx.guitar[0].stop!);
    expect(ctx.guitar[0].stop! - ctx.guitar[0].start).toBeCloseTo(0.25);
    expect(ctx.guitar[0].data.some((sample) => Math.abs(sample) > 0.05)).toBe(
      true,
    );
    expect(
      ctx.guitar[0].data.every(
        (sample) => Number.isFinite(sample) && Math.abs(sample) <= 1,
      ),
    ).toBe(true);
    expect(ctx.oscillators).toHaveLength(0);
    expect(ctx.closed).toBe(true);
    expect(options.onProgress).toHaveBeenLastCalledWith(1.5);
    expect(options.onEnd).toHaveBeenCalledTimes(1);
  });

  it("loops on the audio clock and recreates the exact same pluck for each cycle", async () => {
    const player = new Player();
    const options = { ...opts(), loop: true };
    await player.start(bars, options);
    vi.advanceTimersByTime(980);
    const [ctx] = Context.instances;
    expect(ctx.guitar).toHaveLength(3);
    expect(ctx.guitar[1].start - ctx.guitar[0].start).toBeCloseTo(0.375, 8);
    expect(ctx.guitar[0].data).toEqual(ctx.guitar[1].data);
    expect(
      options.onProgress.mock.calls.every(
        ([beat]) => beat >= 0.75 && beat < 1.5,
      ),
    ).toBe(true);
    player.stop();
    vi.advanceTimersByTime(1000);
    expect(ctx.guitar).toHaveLength(3);
    expect(ctx.closed).toBe(true);
    expect(options.onEnd).not.toHaveBeenCalled();
  });

  it("plays the enabled melody and integer-beat metronome without guitar", async () => {
    const player = new Player();
    await player.start(bars, {
      ...opts(),
      from: 4,
      to: 5.5,
      melody: true,
      click: true,
      guitar: false,
    });
    vi.advanceTimersByTime(1000);
    const [ctx] = Context.instances;
    expect(ctx.guitar).toHaveLength(0);
    expect(ctx.oscillators).toHaveLength(3);
    expect(
      ctx.oscillators.some(
        (event) =>
          Math.abs(
            event.frequency - 440 * 2 ** ((bars[1].melody[0].pitch - 69) / 12),
          ) < 0.01,
      ),
    ).toBe(true);
    const times = ctx.oscillators
      .map((event) => event.start)
      .sort((a, b) => a - b);
    expect(times[0]).toBeCloseTo(times[1]);
    expect(times[2] - times[0]).toBeCloseTo(0.5);
  });

  it("cancels a pending start on stop and ends an empty selection without audio", async () => {
    let resume!: () => void;
    Context.resume = () =>
      new Promise<void>((resolve) => {
        resume = resolve;
      });
    const player = new Player();
    const options = opts();
    const pending = player.start(bars, options);
    player.stop();
    resume();
    await pending;
    vi.advanceTimersByTime(1000);
    expect(options.onProgress).not.toHaveBeenCalled();
    expect(options.onEnd).not.toHaveBeenCalled();
    expect(Context.instances[0].closed).toBe(true);
    await player.start([] as Bar[], options);
    expect(options.onEnd).toHaveBeenCalledOnce();
    expect(Context.instances).toHaveLength(1);
  });
});

it("includes an attack at an exact half-beat start but excludes the half-beat end", async () => {
  const player = new Player();
  const options = { ...opts(), from: 4.5, to: 5 };
  await player.start(bars, options);
  vi.advanceTimersByTime(450);
  const [ctx] = Context.instances;
  expect(ctx.guitar).toHaveLength(1);
  expect(ctx.guitar[0].start).toBeCloseTo(0.04);
  expect(ctx.guitar[0].stop).toBeCloseTo(0.29);
  expect(options.onProgress).toHaveBeenNthCalledWith(1, 4.5);
  expect(options.onProgress).toHaveBeenLastCalledWith(5);
  expect(options.onEnd).toHaveBeenCalledOnce();
});
