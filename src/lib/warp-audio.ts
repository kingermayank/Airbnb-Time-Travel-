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

function playSoftThud(ctx: BaseAudioContext, dest: AudioNode, time: number, freq = 115, gainPeak = 0.14) {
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
  if (method === 'delorean') {
    playSoftThud(ctx, master, at(0.107), 109, 0.19);
    for (const side of [-1, 1]) {
      const t = side === -1 ? 0.308 : 0.323;
      voice(t - 0.113, 0.55, 2400, 540, 0.105, 0.342, side * 0.46, 'air');
      playMechanicalClick(ctx, master, at(t), side < 0 ? 980 : 1470, 0.09);
      playSoftThud(ctx, master, at(t + 0.002), 147, 0.185);
    }
    // Accelerating harmonic engine, then a leftward Doppler pass.
    for (const [n, gain] of [
      [1, 0.15],
      [2, 0.067],
      [3, 0.047],
      [6, 0.027],
    ]) {
      voice(0.29, 1.05, 44 * n, 164 * n, gain, 0.819, 0.16, 'triangle');
    }
    voice(0.36, 1.35, 310, 2100, 0.14, 0.71, -0.04, 'air', 1.7);
    voice(0.49, 0.64, 215, 42, 0.13, 0.075, -0.78, 'triangle');
    playSoftThud(ctx, master, at(0.506), 132, 0.17);
  } else if (method === 'tardis') {
    playSoftThud(ctx, master, at(0.102), 145, 0.145);
    // A rubbing, breathing pair of sweeps follows the lamp and the hinge.
    for (const [i, t] of [0.092, 0.284].entries()) {
      const side = i ? 0.41 : -0.41;
      voice(t, 0.94, 217, 960, 0.19, 0.39, side, 'air', 6);
      voice(t + 0.086, 0.68, 710, 119, 0.16, 0.12, -side, 'air', 7);
      voice(t, 0.83, 77, 161, 0.092, 0.36, side, 'triangle');
      voice(t + 0.087, 0.65, 117, 53, 0.093, 0.115, -side);
    }
    playMechanicalClick(ctx, master, at(0.349), 787, 0.064);
    playSoftThud(ctx, master, at(0.352), 194, 0.136);
    for (let i = 0; i < 7; i++) {
      voice(
        0.47 + 0.029 * i,
        0.46,
        294 * 2 ** (i / 7),
        293.66 * 2 ** (i / 7),
        0.039,
        0.093,
        Math.sin(i * 1.24) * 0.82
      );
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const p = 0.162 + 0.313 * (1 - (1 - i / 10) ** 1.67);
      const side = i % 2 ? 0.48 : -0.48;
      voice(p - 0.029, 0.14, 580, 2650, 0.067, 0.106, side, 'air', 3);
      playMechanicalClick(ctx, master, at(p), i % 2 ? 1940 : 1370, 0.066);
    }
    for (const [i, f] of [1174.66, 880, 587.33, 293.66].entries()) {
      voice(0.175 + i * 0.045, 1.48 - i * 0.18, f * 1.008, f, 0.042, 1.045 - i * 0.18, i % 2 ? 0.56 : -0.56);
    }
    voice(0.44, 1.05, 183, 48, 0.131, 0.127);
    voice(0.45, 1.16, 2900, 380, 0.097, 0.14, 0.2, 'air', 4);
  }
  // Identical intake, landing interval and soft paper tap on the card.
  voice(0.534, 1.12, 460, 2350, 0.136, 0.647, 0, 'air', 1.35);
  voice(0.665, 0.78, 185, 52, 0.118, 0.167);
  playWarmChime(ctx, master, at(0.731), [587.33, 880], 0.92, 0.069);
  voice(0.811, 0.67, 2100, 520, 0.06, 0.36, 0, 'air');
  playSoftThud(ctx, master, at(0.948), 158, 0.087);
}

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
    master.gain.setValueAtTime(initiallyMuted ? 0 : 0.62, ctx.currentTime);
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
        master.gain.setTargetAtTime(muted ? 0 : 0.62, ctx.currentTime, 0.04);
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
