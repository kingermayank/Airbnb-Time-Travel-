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

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playSoftThud(ctx: AudioContext, dest: AudioNode, time: number, freq = 115, gainPeak = 0.14) {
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

function playMechanicalClick(ctx: AudioContext, dest: AudioNode, time: number, pitch = 1400, gainPeak = 0.09) {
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

function playWarmChime(ctx: AudioContext, dest: AudioNode, time: number, notes: number[], duration = 0.75, gainEach = 0.036) {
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

function scheduleDeloreanSpell(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;

  // 1. Soft studio drop landing
  playSoftThud(ctx, master, now + durationSec * 0.08, 128, 0.14);

  // 2. Gull-wing doors swing shut with crisp hydraulic latch
  const latchTime = now + durationSec * 0.34;
  playMechanicalClick(ctx, master, latchTime - 0.04, 880, 0.06);
  playMechanicalClick(ctx, master, latchTime, 1220, 0.11);
  playSoftThud(ctx, master, latchTime + 0.01, 96, 0.12);

  // 3. Headlights ignite + turbine rev
  const revStart = now + durationSec * 0.44;
  const launchTime = now + durationSec * 0.68;
  playMechanicalClick(ctx, master, revStart, 2200, 0.06);

  const eng = ctx.createOscillator();
  const engSub = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const engGain = ctx.createGain();
  eng.type = 'sawtooth';
  engSub.type = 'triangle';
  eng.frequency.setValueAtTime(72, revStart);
  eng.frequency.exponentialRampToValueAtTime(240, launchTime);
  eng.frequency.exponentialRampToValueAtTime(520, launchTime + 0.36);
  engSub.frequency.setValueAtTime(42, revStart);
  engSub.frequency.exponentialRampToValueAtTime(145, launchTime + 0.25);

  lp.type = 'lowpass';
  lp.Q.value = 2.6;
  lp.frequency.setValueAtTime(220, revStart);
  lp.frequency.exponentialRampToValueAtTime(1600, launchTime + 0.2);

  engGain.gain.setValueAtTime(0.0001, revStart);
  engGain.gain.linearRampToValueAtTime(0.11, launchTime);
  engGain.gain.exponentialRampToValueAtTime(0.0001, launchTime + 0.5);

  eng.connect(lp);
  engSub.connect(lp);
  lp.connect(engGain);
  engGain.connect(master);
  eng.start(revStart);
  engSub.start(revStart);
  eng.stop(launchTime + 0.55);
  engSub.stop(launchTime + 0.55);

  // 4. Clean aerodynamic zip + warm arrival chord
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = createNoiseBuffer(ctx, 0.65);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.8;
  bp.frequency.setValueAtTime(600, launchTime);
  bp.frequency.exponentialRampToValueAtTime(2800, launchTime + 0.22);
  bp.frequency.exponentialRampToValueAtTime(420, launchTime + 0.55);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, launchTime);
  ng.gain.linearRampToValueAtTime(0.14, launchTime + 0.08);
  ng.gain.exponentialRampToValueAtTime(0.0001, launchTime + 0.56);
  noiseSrc.connect(bp);
  bp.connect(ng);
  ng.connect(master);
  noiseSrc.start(launchTime);
  noiseSrc.stop(launchTime + 0.6);

  playWarmChime(ctx, master, now + durationSec * 0.78, [392.0, 523.25, 659.25], 0.7, 0.032);
}

function scheduleTardisSpell(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;

  // 1. Clean studio drop
  playSoftThud(ctx, master, now + durationSec * 0.07, 108, 0.13);

  // Two beacon pulses and a staggered double latch as the doors open.
  playMechanicalClick(ctx, master, now + durationSec * 0.53, 880, 0.065);
  playMechanicalClick(ctx, master, now + durationSec * 0.56, 1050, 0.05);
  const noiseBuf = createNoiseBuffer(ctx, 0.65);
  [0.24, 0.39].forEach((ratio, idx) => {
    const t = now + durationSec * ratio;
    const len = 0.52;
    const peak = t + len * 0.42;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 5.4;
    bp.frequency.setValueAtTime(340 + idx * 35, t);
    bp.frequency.exponentialRampToValueAtTime(920 + idx * 60, peak);
    bp.frequency.exponentialRampToValueAtTime(250, t + len);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(148 + idx * 8, t);
    osc.frequency.exponentialRampToValueAtTime(215 + idx * 14, peak);
    osc.frequency.exponentialRampToValueAtTime(118, t + len);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11 - idx * 0.012, peak);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);

    src.connect(bp);
    bp.connect(g);
    osc.connect(g);
    g.connect(master);
    src.start(t);
    osc.start(t);
    src.stop(t + len + 0.04);
    osc.stop(t + len + 0.04);
  });

  // 3. Airy golden lantern resolution chime
  playWarmChime(ctx, master, now + durationSec * 0.78, [329.63, 440.0, 659.25], 0.75, 0.032);
}

function scheduleTimeStoneSpell(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;

  // 1. Precision Swiss-watch metallic iris clicks as rings counter-rotate
  const tickCount = 9;
  for (let i = 0; i < tickCount; i++) {
    const frac = i / (tickCount - 1);
    const t = now + durationSec * (0.18 + frac * 0.44);
    playMechanicalClick(ctx, master, t, 1450 + frac * 980, 0.055);
  }

  // 2. Emerald core resonant bell bloom
  const bloomTime = now + durationSec * 0.56;
  playWarmChime(ctx, master, bloomTime, [369.99, 554.37, 739.99, 1108.73], 1.15, 0.034);
}

export function startWarpAudio(
  method: TeleportationMethodId,
  durationMs: number,
  initiallyMuted = getMuteState(),
): WarpAudioController {
  const noop: WarpAudioController = { stop: () => {}, setMuted: () => {} };
  if (typeof window === 'undefined') return noop;

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return noop;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let stopped = false;

  try {
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.setValueAtTime(initiallyMuted ? 0 : 0.62, ctx.currentTime);
    master.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const durationSec = Math.max(1.5, durationMs / 1000);
    if (method === 'delorean') scheduleDeloreanSpell(ctx, master, durationSec);
    else if (method === 'tardis') scheduleTardisSpell(ctx, master, durationSec);
    else scheduleTimeStoneSpell(ctx, master, durationSec);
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
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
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
      playWarmChime(ctx, master, now + 0.09, active ? [554.37, 739.99, 1108.73] : [493.88, 369.99], 0.45, 0.028);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // ignore
  }
}
