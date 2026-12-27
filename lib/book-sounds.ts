import { getAudioContext, playerGain, retainAudioContext } from "@/lib/audio-context";

const MASTER_GAIN = 0.2;
const MIN_TAP_GAP = 0.045;
const LAND_AT = 0.2;
const SEAT_AT = 0.22;

type Output = { master: GainNode; white: AudioBuffer; friction: AudioBuffer };

const buffers = new WeakMap<AudioContext, Omit<Output, "master">>();

function whiteNoise(ctx: AudioContext, seconds: number) {
  const length = Math.ceil(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function frictionNoise(ctx: AudioContext, seconds: number) {
  const length = Math.ceil(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const grain = Math.max(1, Math.round(ctx.sampleRate * 0.003));
  let target = 0.6;
  let amp = 0.6;
  for (let i = 0; i < length; i++) {
    if (i % grain === 0) {
      target = Math.random() < 0.06 ? 1.5 : 0.3 + Math.random() * 0.7;
    }
    amp += (target - amp) * 0.02;
    data[i] = (Math.random() * 2 - 1) * amp;
  }
  return buffer;
}

function ensureOutput() {
  const ctx = getAudioContext();
  if (!ctx) return null;
  let noise = buffers.get(ctx);
  if (!noise) {
    noise = { white: whiteNoise(ctx, 0.5), friction: frictionNoise(ctx, 0.6) };
    buffers.set(ctx, noise);
  }
  return { ctx, master: playerGain(ctx, "book", MASTER_GAIN), ...noise };
}

function burst(
  ctx: AudioContext,
  out: Output,
  buffer: AudioBuffer,
  at: number,
  {
    type,
    frequency,
    to,
    q = 0.8,
    attack,
    decay,
    gain,
  }: {
    type: BiquadFilterType;
    frequency: number;
    to?: number;
    q?: number;
    attack: number;
    decay: number;
    gain: number;
  },
) {
  const peakAt = at + attack;
  const end = peakAt + decay * 1.6;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(frequency, at);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, peakAt + decay);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(gain, peakAt);
  env.gain.setTargetAtTime(0, peakAt, decay / 3);
  source.connect(filter).connect(env).connect(out.master);
  const offset = Math.random() * Math.max(0, buffer.duration - (end - at) - 0.01);
  source.start(at, offset);
  source.stop(end + 0.02);
  source.onended = () => env.disconnect();
}

function body(
  ctx: AudioContext,
  out: Output,
  at: number,
  { frequency, decay, gain }: { frequency: number; decay: number; gain: number },
) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, at);
  osc.frequency.exponentialRampToValueAtTime(frequency * 0.88, at + decay);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(env).connect(out.master);
  osc.start(at);
  osc.stop(at + decay + 0.02);
  osc.onended = () => env.disconnect();
}

export interface BookSounds {
  prepare: () => void;
  pull: () => void;
  push: () => void;
  tap: () => void;
  dispose: () => void;
}

export function createBookSounds(): BookSounds {
  const release = retainAudioContext();
  let disposed = false;
  let lastTap = Number.NEGATIVE_INFINITY;
  const live = () => (disposed ? null : ensureOutput());

  return {
    prepare() {
      live();
    },
    pull() {
      const out = live();
      if (!out) return;
      const { ctx } = out;
      const now = ctx.currentTime;
      burst(ctx, out, out.white, now, {
        type: "highpass",
        frequency: 3200,
        attack: 0.001,
        decay: 0.012,
        gain: 0.3,
      });
      burst(ctx, out, out.friction, now + 0.008, {
        type: "bandpass",
        frequency: 850,
        to: 2000,
        q: 0.7,
        attack: 0.05,
        decay: 0.17,
        gain: 0.75,
      });
      burst(ctx, out, out.white, now + LAND_AT, {
        type: "lowpass",
        frequency: 1100,
        q: 0.5,
        attack: 0.002,
        decay: 0.06,
        gain: 0.45,
      });
      body(ctx, out, now + LAND_AT, { frequency: 190, decay: 0.07, gain: 0.22 });
    },
    push() {
      const out = live();
      if (!out) return;
      const { ctx } = out;
      const now = ctx.currentTime;
      burst(ctx, out, out.friction, now, {
        type: "bandpass",
        frequency: 1800,
        to: 750,
        q: 0.7,
        attack: 0.04,
        decay: 0.17,
        gain: 0.65,
      });
      burst(ctx, out, out.white, now + SEAT_AT, {
        type: "highpass",
        frequency: 2200,
        attack: 0.001,
        decay: 0.01,
        gain: 0.35,
      });
      burst(ctx, out, out.white, now + SEAT_AT, {
        type: "lowpass",
        frequency: 600,
        q: 0.6,
        attack: 0.002,
        decay: 0.08,
        gain: 0.75,
      });
      body(ctx, out, now + SEAT_AT, { frequency: 115, decay: 0.09, gain: 0.4 });
    },
    tap() {
      const out = live();
      if (!out) return;
      const { ctx } = out;
      const now = ctx.currentTime;
      if (now - lastTap < MIN_TAP_GAP) return;
      lastTap = now;
      burst(ctx, out, out.friction, now, {
        type: "bandpass",
        frequency: 2600 + Math.random() * 900,
        to: 1800,
        attack: 0.004,
        decay: 0.04,
        gain: 0.3,
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      release();
    },
  };
}
