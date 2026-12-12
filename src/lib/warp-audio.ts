/**
 * Tactile procedural Web Audio sound design for WarpBnB's Design Spells.
 * Soft, refined mechanical and playful cues — crisp, never harsh, zero audio files needed.
 */
import type { TeleportationMethodId } from '../components/warp/types';
import { getMuteState } from './sound-effects';

export interface WarpAudioController {
  stop: () => void;
  setMuted: (muted: boolean) => void;
}

function createNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playSoftThud(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  freq = 115,
  gainPeak = 0.14
) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gainPeak, time + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.16);
}

function playMechanicalClick(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  pitch = 1400,
  gainPeak = 0.09
) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, time);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, time + 0.038);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gainPeak, time + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.055);
}

function playWarmChime(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  notes: number[],
  duration = 0.75,
  gainEach = 0.036
) {
  notes.forEach((freq, idx) => {
    const t = time + idx * 0.035;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainEach, t + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  });
}

// Prepare the audio context inside the gesture. The GLB may need several
// frames to warm up, by which point mobile browsers can block audio.
let primed: AudioContext | undefined;
export function primeWarpAudio() {
  if (typeof window === 'undefined') return;
  try {
    primed ??= new AudioContext();
    if (primed.state === 'suspended') void primed.resume().catch(() => {});
  } catch {
    /* Sound is optional. */
  }
}

// Original foley and tuned partials. Use the same score for live playback
// and deterministic OfflineAudioContext renders.
export function score(
  ctx: BaseAudioContext,
  master: GainNode,
  method: TeleportationMethodId,
  duration: number
) {
  const start = ctx.currentTime + 0.012;
  const at = (p: number) => start + p * duration;
  const noise = createNoiseBuffer(ctx, 2);
  const echo = ctx.createDelay();
  echo.delayTime.value = 0.127;
  const wet = ctx.createGain();
  wet.gain.value = 0.165;
  echo.connect(wet).connect(master);
  wet.connect(echo);
  function voice(
    p: number,
    len: number,
    from: number,
    to: number,
    gain: number,
    attack: number,
    pan = 0,
    type: OscillatorType | 'air' = 'sine',
    resonance = 1
  ) {
    const t = at(p);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.00001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, t + len);
    const position = ctx.createStereoPanner();
    position.pan.value = pan;
    g.connect(position).connect(master);
    position.connect(echo);
    let source: AudioBufferSourceNode | OscillatorNode;
    let pitch: AudioParam;
    if (type === 'air') {
      source = ctx.createBufferSource();
      source.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = resonance;
      pitch = f.frequency;
      source.connect(f).connect(g);
    } else {
      source = ctx.createOscillator();
      source.type = type;
      pitch = source.frequency;
      source.connect(g);
    }
    pitch.setValueAtTime(from, t);
    pitch.exponentialRampToValueAtTime(to, t + len);
    source.start(t);
    source.stop(t + len + 0.01);
  }
  // A low fifth grounds the three departures in the same key.
  voice(0.114, 1.94, 73.42, 73.42, 0.081, 0.63);
  voice(0.197, 1.47, 110, 110, 0.037, 0.37, 0.19);
  if (method === 'delorean') {
    for (const side of [-1, 1]) {
      const t = side === -1 ? 0.209 : 0.226;
      voice(t - 0.1, 0.57, 1980, 370, 0.16, 0.4, side * 0.56, 'air', 1.6);
      playMechanicalClick(ctx, master, at(t), side < 0 ? 945 : 1260, 0.07);
      playSoftThud(ctx, master, at(t + 0.002), 147, 0.184);
      voice(t, 0.21, 860, 225, 0.23, 0.014, side * 0.44, 'air');
    }
    // Bring the motor around the listener, then downshift before the launch.
    for (const [n, gain] of [
      [1, 0.106],
      [2, 0.052],
      [3, 0.035],
      [4, 0.016],
      [6, 0.018],
    ]) {
      voice(0.03, 1.52, 37 * n, 51 * n, gain * 0.66, 0.34, -0.2, 'triangle');
      voice(0.218, 1.17, 48 * n, 118 * n, gain * 0.85, 0.723, 0.36, 'triangle');
      voice(0.388, 1.05, 73 * n, 215 * n, gain, 0.617, 0, 'triangle');
    }
    voice(0.244, 1.35, 190, 1600, 0.22, 0.67, 0.51, 'air', 1.4);
    voice(0.403, 0.91, 625, 3600, 0.18, 0.65, -0.22, 'air', 1.58);
    for (let j = 0; j < 10; j++) {
      voice(0.462 + 0.009 * j, 0.135, 3100, 530, 0.057, 0.009, Math.sin(j * 12.1) * 0.56, 'air');
    }
    playSoftThud(ctx, master, at(0.551), 112, 0.213);
    voice(0.55, 1.36, 870, 65, 0.31, 0.053, 0, 'air', 0.77);
    voice(0.551, 0.85, 132, 33, 0.136, 0.028);
  } else if (method === 'tardis') {
    // Bowed friction in paired rising and falling formants. The beacon
    // crests at .073, .219, .365 and .511 on the normalized clock.
    for (const [i, t] of [0.007, 0.153, 0.299, 0.445].entries()) {
      const side = i % 2 ? 0.49 : -0.49;
      for (const [n, gain] of [
        [1, 0.215],
        [2.04, 0.111],
        [3.09, 0.058],
      ]) {
        voice(t, 0.84, 167 * n, 760 * n, gain, 0.303, side, 'air', 6);
        voice(t + 0.063, 0.71, 512 * n, 98 * n, gain, 0.113, -side, 'air', 7);
      }
      voice(t, 0.72, 66, 144, 0.058, 0.27, side, 'triangle');
      voice(t + 0.064, 0.73, 111, 44, 0.079, 0.095, -side);
    }
    for (let i = 0; i < 9; i++) {
      const side = Math.sin(i * 1.33) * 0.76;
      voice(0.301 + i * 0.031, 0.79, 293.66 * 2 ** (i / 7), 294 * 2 ** (i / 7), 0.021, 0.185, side);
      voice(0.298 + i * 0.031, 0.72, 418, 109, 0.099, 0.233, side, 'air');
    }
    voice(0.553, 1.36, 1250, 86, 0.27, 0.371, 0, 'air', 1.67);
    voice(0.639, 1.03, 166, 46, 0.16, 0.043);
  } else {
    // Reversed crystal tails meet the clicks of the two moving rings.
    for (let i = 0; i < 11; i++) {
      const t = 0.194 + 0.344 * (1 - (1 - i / 11) ** 1.57);
      const side = i % 2 ? 0.48 : -0.48;
      voice(t - 0.046, 0.286, 580, 2780, 0.088, 0.206, side, 'air', 3);
      playMechanicalClick(ctx, master, at(t), i % 2 ? 1940 : 1370, 0.054);
    }
    for (const [i, f] of [1174.66, 880, 587.33, 293.66, 146.83].entries()) {
      voice(
        0.193 + i * 0.045,
        1.94 - i * 0.216,
        f * 1.014,
        f,
        0.038,
        1.59 - i * 0.216,
        i % 2 ? 0.55 : -0.55
      );
    }
    voice(0.486, 1.51, 142, 33, 0.149, 0.261);
    voice(0.522, 1.42, 3100, 210, 0.155, 0.124, 0.2, 'air', 2.1);
    for (let i = 0; i < 6; i++) {
      const p = 0.708 + i * 0.017;
      const side = i % 2 ? 0.51 : -0.51;
      voice(p - 0.169, 0.93, 1300, 405, 0.099, 0.789, side, 'air', 2.9);
      voice(p, 0.49, 1174.66 / (1 + (i % 3)), 1174.66 / (1 + (i % 3)), 0.026, 0.011, side);
    }
  }
  const arrival = method === 'tardis' ? 0.728 : method === 'delorean' ? 0.854 : 0.82;
  voice(arrival - 0.14, 1.03, 321, 1940, 0.095, 0.568, 0, 'air', 1.15);
  playWarmChime(ctx, master, at(arrival), [587.33, 880], 0.95, 0.057);
  playSoftThud(ctx, master, at(arrival + 0.035), 127, 0.074);
}

const WARP_GAIN = 1.55;

export function startWarpAudio(
  method: TeleportationMethodId,
  durationMs: number,
  initiallyMuted = getMuteState()
): WarpAudioController {
  const noop: WarpAudioController = { stop: () => {}, setMuted: () => {} };
  if (typeof window === 'undefined') return noop;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return noop;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let stopped = false;

  try {
    ctx = primed ?? new AudioCtx();
    primed = undefined;
    master = ctx.createGain();
    master.gain.setValueAtTime(initiallyMuted ? 0 : WARP_GAIN, ctx.currentTime);
    master.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const durationSec = Math.max(1.5, durationMs / 1000);
    score(ctx, master, method, durationSec);
  } catch {
    return noop;
  }

  return {
    setMuted(muted: boolean) {
      if (!ctx || !master || stopped) return;
      try {
        master.gain.setTargetAtTime(muted ? 0 : WARP_GAIN, ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    },
    stop() {
      if (stopped || !ctx || !master) return;
      stopped = true;
      const c = ctx;
      const m = master;
      try {
        m.gain.cancelScheduledValues(c.currentTime);
        m.gain.setTargetAtTime(0.0001, c.currentTime, 0.05);
        window.setTimeout(() => {
          c.close().catch(() => {});
        }, 160);
      } catch {
        c.close().catch(() => {});
      }
    },
  };
}

/**
 * Play a tiny, delightful tactile micro-sound when clicking the interactive 3D charm.
 */
export function playMiniSpellSound(method: TeleportationMethodId, active: boolean) {
  if (typeof window === 'undefined' || getMuteState()) return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = primed ?? new AudioCtx();
    primed = undefined;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.42, ctx.currentTime);
    master.connect(ctx.destination);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    if (method === 'delorean') {
      playMechanicalClick(ctx, master, now, active ? 1150 : 840, 0.11);
      playSoftThud(ctx, master, now + 0.04, active ? 120 : 95, 0.1);
      if (active) playWarmChime(ctx, master, now + 0.08, [587.33, 880], 0.35, 0.025);
    } else if (method === 'tardis') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.36);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.4);
      playWarmChime(ctx, master, now + 0.06, [440, 659.25], 0.42, 0.026);
    } else {
      playMechanicalClick(ctx, master, now, 1700, 0.06);
      playMechanicalClick(ctx, master, now + 0.06, 2100, 0.055);
      playWarmChime(
        ctx,
        master,
        now + 0.09,
        active ? [554.37, 739.99, 1108.73] : [493.88, 369.99],
        0.45,
        0.028
      );
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // ignore
  }
}
