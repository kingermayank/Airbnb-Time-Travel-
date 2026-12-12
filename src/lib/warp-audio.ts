/**
 * The three original stereo cues are made by scripts/warp_foley.py.
 * Each has a shared first half-second for the selection lifting off the page,
 * followed by the camera move. Start the two sections independently so a
 * slow model load cannot move the latch, lamp or jewel sound ahead of the shot.
 */
import type { TeleportationMethodId } from '../components/warp/types';
import { LIFT_MS } from '../components/warp/journey';
import { getMuteState } from './sound-effects';

export interface WarpAudioController {
  playRide: (frameTime: number) => void;
  stop: (letRing?: boolean) => void;
  setMuted: (muted: boolean) => void;
}

const clips = new Map<TeleportationMethodId, Promise<AudioBuffer>>();
function clip(method: TeleportationMethodId, decoder: BaseAudioContext) {
  let request = clips.get(method);
  if (!request) {
    request = fetch('/sounds/warp/' + method + '.mp3')
      .then(response => {
        if (!response.ok) throw new Error('Unavailable warp sound');
        return response.arrayBuffer();
      })
      .then(bytes => decoder.decodeAudioData(bytes))
      .catch(error => {
        clips.delete(method);
        throw error;
      });
    clips.set(method, request);
  }
  return request;
}

export function preloadWarpAudio(method: TeleportationMethodId) {
  // Decode ahead of the click without starting a playback device.
  if (clips.has(method) || typeof OfflineAudioContext === 'undefined') return;
  try {
    void clip(method, new OfflineAudioContext(2, 1, 48000)).catch(() => {});
  } catch {
    // Older browsers decode in the activated context instead.
  }
}

let context: AudioContext | undefined;
let idle: number | undefined;

// Only called by Confirm and Replay, inside the actual user gesture.
export function primeWarpAudio() {
  try {
    window.clearTimeout(idle);
    context ??= new AudioContext({ latencyHint: 'interactive' });
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {
    // Playback is optional. Checkout still works without an audio device.
  }
}

export function startWarpAudio(method: TeleportationMethodId): WarpAudioController | null {
  const ctx = context;
  if (!ctx) return null;
  window.clearTimeout(idle);
  const master = ctx.createGain();
  master.gain.value = getMuteState() ? 0 : 1;
  master.connect(ctx.destination);
  const sources = new Set<AudioBufferSourceNode>();
  let stopped = false;
  const sound = clip(method, ctx);
  const lift = LIFT_MS / 1000;

  const play = (frameTime: number, ride: boolean) => {
    void sound
      .then(buffer => {
        if (stopped) return;
        const late = Math.max(0, (performance.now() - frameTime) / 1000);
        const offset = ride ? lift + late : late > 0.08 ? late : 0;
        const duration = ride ? buffer.duration - offset : lift - late;
        if (duration <= 0) return;
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.connect(master);
        node.onended = () => {
          sources.delete(node);
          node.disconnect();
        };
        sources.add(node);
        node.start(ctx.currentTime, offset, duration);
      })
      .catch(() => {
        // Missing or undecodable audio never blocks the visual transition.
      });
  };
  play(performance.now(), false);
  return {
    playRide: time => play(time, true),
    setMuted(muted) {
      if (!stopped) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.012);
    },
    stop(letRing = false) {
      if (stopped) return;
      stopped = true;
      if (!letRing) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
        for (const node of sources) node.stop(ctx.currentTime + 0.055);
      }
      window.setTimeout(() => master.disconnect(), letRing ? 900 : 90);
      // Allow an immediate replay to reuse the unlocked device.
      idle = window.setTimeout(() => {
        if (context !== ctx) return;
        context = undefined;
        void ctx.close().catch(() => {});
      }, 1500);
    },
  };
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
