type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let users = 0;

export interface SoundSettingsEntry {
  depth: number;
  enabled: boolean;
  volume: number;
}

const providers = new Set<SoundSettingsEntry>();
let allowed = true;
let volume = 1;

function applySettings() {
  let chosen: SoundSettingsEntry | undefined;
  for (const entry of providers) {
    if (!chosen || entry.depth >= chosen.depth) chosen = entry;
  }
  allowed = chosen?.enabled ?? true;
  volume = Math.min(1, Math.max(0, chosen?.volume ?? 1));
  if (master) master.gain.value = volume;
}

export function registerSoundSettings(entry: SoundSettingsEntry) {
  providers.add(entry);
  applySettings();
  return {
    update: applySettings,
    release() {
      providers.delete(entry);
      applySettings();
    },
  };
}

export function retainAudioContext() {
  users++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users--;
    if (users === 0 && context) {
      void context.close();
      context = null;
      master = null;
    }
  };
}

export function getAudioContext(): AudioContext | null {
  if (!allowed || volume <= 0) return null;
  if (!context) {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume().catch(() => undefined);
  return context;
}

export function audioOutput(ctx: AudioContext): AudioNode {
  if (master?.context !== ctx) {
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  return master;
}

const gains = new WeakMap<BaseAudioContext, Map<string, GainNode>>();

export function playerGain(ctx: AudioContext, key: string, level: number): GainNode {
  let byKey = gains.get(ctx);
  if (!byKey) {
    byKey = new Map();
    gains.set(ctx, byKey);
  }
  let gain = byKey.get(key);
  if (!gain) {
    gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(audioOutput(ctx));
    byKey.set(key, gain);
  }
  return gain;
}
