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
  // Hinge, ignition and a short motor rise. The last chime is shared.
  if (method === 'delorean') {
    for (const [t, pan] of [
      [0.367, 0.48],
      [0.524, -0.45],
    ]) {
      voice(t - 0.112, 0.54, 1700, 460, 0.114, 0.35, pan, 'air', 1.9);
      playMechanicalClick(ctx, master, at(t), 995, 0.078);
      playSoftThud(ctx, master, at(t + 0.007), 152, 0.163);
      voice(t, 0.25, 640, 208, 0.15, 0.021, pan, 'air');
    }
    for (const [n, gain] of [
      [1, 0.087],
      [2, 0.046],
      [3, 0.025],
      [5, 0.014],
    ]) {
      voice(0.23, 1.42, 39 * n, 52 * n, gain * 0.68, 0.54, 0.28, 'triangle');
      voice(0.468, 1.13, 52 * n, 192 * n, gain, 0.733, 0, 'triangle');
    }
    voice(0.282, 1.1, 331, 1060, 0.097, 0.55, 0.24, 'air');
    playWarmChime(ctx, master, at(0.675), [880, 1174.66], 0.34, 0.029);
  } else if (method === 'tardis') {
    // A softly bowed pitch follows each pulse of the roof lamp.
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 5.46;
      const pan = i % 2 ? 0.39 : -0.39;
      for (const [f, g] of [
        [1, 0.185],
        [2.03, 0.091],
        [3.06, 0.05],
      ]) {
        voice(t - 0.083, 0.79, 153 * f, 700 * f, g, 0.3, pan, 'air', 5);
        voice(t, 0.71, 517 * f, 113 * f, g, 0.071, -pan, 'air', 7);
      }
      voice(t - 0.078, 0.74, 70, 132, 0.056, 0.27, pan, 'triangle');
      voice(t, 0.67, 125, 52, 0.072, 0.096, -pan);
    }
    voice(0.451, 1.25, 1080, 135, 0.132, 0.5, -0.26, 'air', 1.63);
  } else {
    // The escapement winds forward as each partial plays backwards.
    for (let i = 0; i < 7; i++) {
      const t = 0.282 + 0.347 * (1 - (1 - i / 7) ** 1.42);
      const pan = i % 2 ? 0.31 : -0.31;
      voice(t - 0.041, 0.225, 580, 2780, 0.065, 0.147, pan, 'air', 3);
      playMechanicalClick(ctx, master, at(t), i % 2 ? 1940 : 1370, 0.046);
    }
    for (const [i, f] of [1174.66, 880, 587.33, 293.66, 146.83].entries()) {
      const t = 0.255 + i * 0.061;
      const attack = (0.688 - t) * duration;
      voice(t, attack + 0.42, f * 1.017, f, 0.031, attack, i % 2 ? 0.38 : -0.38);
    }
    voice(0.58, 0.91, 115, 52, 0.088, 0.316);
  }
  voice(0.585, 1.04, 271, 1460, 0.123, 0.614, 0, 'air', 1.17);
  voice(0.763, 0.77, 164, 48, 0.085, 0.063);
  playWarmChime(ctx, master, at(0.829), [587.33, 880], 0.78, 0.048);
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
