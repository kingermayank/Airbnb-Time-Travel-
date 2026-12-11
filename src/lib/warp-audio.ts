/**
 * Procedural Web Audio synthesizer for WarpBnB's 3 bespoke teleportation sequences.
 * Generates zero-dependency spatial audio unique to each machine:
 * - DeLorean: revving engine sweep, flux harmonic shimmer, lightning crackles, 88 MPH boom
 * - TARDIS: iconic rhythmic breathing "vworp-vworp" oscillation + deep vortex drone + materialization chime
 * - Time Stone: arcane Tibetan-bowl harmonic pad, accelerating clockwork ticks, Mirror Dimension glass chimes
 *
 * Always respects global mute state and returns a clean stop() handle.
 */
import type { TeleportationMethodId } from '../components/warp/types';
import { getMuteState } from './sound-effects';

export interface WarpAudioController {
  stop: () => void;
  setMuted: (muted: boolean) => void;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleDelorean(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;
  const peakTime = now + durationSec * 0.62; // ~88 MPH ignition
  const endTime = now + durationSec;

  // 1. Turbine / V6 engine sweep (sawtooth through resonant lowpass)
  const engineOsc = ctx.createOscillator();
  const engineSub = ctx.createOscillator();
  const engineFilter = ctx.createBiquadFilter();
  const engineGain = ctx.createGain();

  engineOsc.type = 'sawtooth';
  engineSub.type = 'triangle';
  engineOsc.frequency.setValueAtTime(52, now);
  engineOsc.frequency.exponentialRampToValueAtTime(140, now + durationSec * 0.35);
  engineOsc.frequency.exponentialRampToValueAtTime(260, peakTime);
  engineOsc.frequency.exponentialRampToValueAtTime(70, endTime);

  engineSub.frequency.setValueAtTime(28, now);
  engineSub.frequency.exponentialRampToValueAtTime(95, peakTime);
  engineSub.frequency.exponentialRampToValueAtTime(34, endTime);

  engineFilter.type = 'lowpass';
  engineFilter.Q.value = 3.5;
  engineFilter.frequency.setValueAtTime(180, now);
  engineFilter.frequency.exponentialRampToValueAtTime(1600, peakTime);
  engineFilter.frequency.exponentialRampToValueAtTime(220, endTime);

  engineGain.gain.setValueAtTime(0.001, now);
  engineGain.gain.linearRampToValueAtTime(0.18, now + 0.5);
  engineGain.gain.linearRampToValueAtTime(0.24, peakTime);
  engineGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 0.55);

  engineOsc.connect(engineFilter);
  engineSub.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(master);

  engineOsc.start(now);
  engineSub.start(now);
  engineOsc.stop(endTime);
  engineSub.stop(endTime);

  // 2. Flux capacitor harmonic whine (dual detuned sine/triangle climbing pitch)
  const fluxA = ctx.createOscillator();
  const fluxB = ctx.createOscillator();
  const fluxGain = ctx.createGain();

  fluxA.type = 'sine';
  fluxB.type = 'triangle';
  fluxA.frequency.setValueAtTime(310, now);
  fluxA.frequency.exponentialRampToValueAtTime(1480, peakTime);
  fluxB.frequency.setValueAtTime(315, now);
  fluxB.frequency.exponentialRampToValueAtTime(1510, peakTime);

  fluxGain.gain.setValueAtTime(0.001, now);
  fluxGain.gain.linearRampToValueAtTime(0.06, now + 1.2);
  fluxGain.gain.linearRampToValueAtTime(0.14, peakTime);
  fluxGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 0.35);

  fluxA.connect(fluxGain);
  fluxB.connect(fluxGain);
  fluxGain.connect(master);
  fluxA.start(now);
  fluxB.start(now);
  fluxA.stop(peakTime + 0.4);
  fluxB.stop(peakTime + 0.4);

  // 3. Electric arc crackles leading up to 88 MPH
  const noiseBuf = createNoiseBuffer(ctx, 0.3);
  const crackleTimes = [0.28, 0.42, 0.51, 0.57];
  crackleTimes.forEach((ratio, i) => {
    const t = now + durationSec * ratio;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600 + i * 700;
    bp.Q.value = 2.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.16);
  });

  // 4. 88 MPH Sonic Boom + Temporal Rift Tear
  const boomOsc = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boomOsc.type = 'sine';
  boomOsc.frequency.setValueAtTime(160, peakTime);
  boomOsc.frequency.exponentialRampToValueAtTime(28, peakTime + 0.85);
  boomGain.gain.setValueAtTime(0.001, peakTime);
  boomGain.gain.linearRampToValueAtTime(0.42, peakTime + 0.025);
  boomGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 1.2);
  boomOsc.connect(boomGain);
  boomGain.connect(master);
  boomOsc.start(peakTime);
  boomOsc.stop(peakTime + 1.3);

  const tearBuf = createNoiseBuffer(ctx, 1.4);
  const tearSrc = ctx.createBufferSource();
  tearSrc.buffer = tearBuf;
  const tearFilter = ctx.createBiquadFilter();
  tearFilter.type = 'bandpass';
  tearFilter.Q.value = 1.6;
  tearFilter.frequency.setValueAtTime(3200, peakTime);
  tearFilter.frequency.exponentialRampToValueAtTime(240, peakTime + 1.1);
  const tearGain = ctx.createGain();
  tearGain.gain.setValueAtTime(0.001, peakTime);
  tearGain.gain.linearRampToValueAtTime(0.28, peakTime + 0.04);
  tearGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 1.25);
  tearSrc.connect(tearFilter);
  tearFilter.connect(tearGain);
  tearGain.connect(master);
  tearSrc.start(peakTime);
  tearSrc.stop(peakTime + 1.3);

  // 5. Crisp arrival shimmer chord
  const arrivalTime = now + durationSec * 0.78;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, arrivalTime);
    g.gain.setValueAtTime(0.001, arrivalTime);
    g.gain.linearRampToValueAtTime(0.045, arrivalTime + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, endTime);
    osc.connect(g);
    g.connect(master);
    osc.start(arrivalTime);
    osc.stop(endTime);
  });
}

function scheduleTardis(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;
  const endTime = now + durationSec;

  // 1. Deep swirling Time Vortex drone
  const padA = ctx.createOscillator();
  const padB = ctx.createOscillator();
  const padFilter = ctx.createBiquadFilter();
  const padGain = ctx.createGain();

  padA.type = 'sawtooth';
  padB.type = 'triangle';
  padA.frequency.setValueAtTime(73.42, now); // D2
  padB.frequency.setValueAtTime(110.0, now); // A2
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(220, now);
  padFilter.frequency.linearRampToValueAtTime(640, now + durationSec * 0.5);
  padFilter.frequency.linearRampToValueAtTime(260, endTime);
  padFilter.Q.value = 2.4;

  padGain.gain.setValueAtTime(0.001, now);
  padGain.gain.linearRampToValueAtTime(0.11, now + 0.6);
  padGain.gain.setValueAtTime(0.11, endTime - 0.9);
  padGain.gain.exponentialRampToValueAtTime(0.001, endTime);

  padA.connect(padFilter);
  padB.connect(padFilter);
  padFilter.connect(padGain);
  padGain.connect(master);
  padA.start(now);
  padB.start(now);
  padA.stop(endTime);
  padB.stop(endTime);

  // 2. Signature 4-pulse rhythmic "vworp-vworp" wheeze-groan cycles
  const noiseBuf = createNoiseBuffer(ctx, 1.3);
  const pulseStarts = [0.05, 0.25, 0.45, 0.66];
  pulseStarts.forEach((ratio, idx) => {
    const t = now + durationSec * ratio;
    const pulseLen = 1.05;
    const peak = t + pulseLen * 0.42;

    // Resonant metallic scrape / breath noise
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 6.5;
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(920, peak);
    bp.frequency.exponentialRampToValueAtTime(240, t + pulseLen);

    // Groaning pitch oscillator underneath
    const groan = ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(145 - idx * 4, t);
    groan.frequency.exponentialRampToValueAtTime(210, peak);
    groan.frequency.exponentialRampToValueAtTime(92, t + pulseLen);

    const groanFilter = ctx.createBiquadFilter();
    groanFilter.type = 'bandpass';
    groanFilter.Q.value = 4.2;
    groanFilter.frequency.setValueAtTime(420, t);
    groanFilter.frequency.exponentialRampToValueAtTime(840, peak);
    groanFilter.frequency.exponentialRampToValueAtTime(280, t + pulseLen);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, peak);
    g.gain.exponentialRampToValueAtTime(0.001, t + pulseLen);

    src.connect(bp);
    bp.connect(g);
    groan.connect(groanFilter);
    groanFilter.connect(g);
    g.connect(master);

    src.start(t);
    groan.start(t);
    src.stop(t + pulseLen + 0.05);
    groan.stop(t + pulseLen + 0.05);
  });

  // 3. Final crystalline materialization landing chord
  const landTime = now + durationSec * 0.8;
  [293.66, 440, 587.33, 880].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, landTime);
    g.gain.setValueAtTime(0.001, landTime);
    g.gain.linearRampToValueAtTime(0.045, landTime + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, endTime);
    osc.connect(g);
    g.connect(master);
    osc.start(landTime);
    osc.stop(endTime);
  });
}

function scheduleTimeStone(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;
  const endTime = now + durationSec;

  // 1. Resonant mystic bowl harmonic chord (E-B-F#-G# mystical shimmer)
  const freqs = [164.81, 246.94, 369.99, 493.88, 739.99];
  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.018, now + durationSec * 0.65);
    osc.frequency.exponentialRampToValueAtTime(freq, endTime);

    lfo.type = 'sine';
    lfo.frequency.value = 3.2 + idx * 0.7;
    lfoGain.gain.value = freq * 0.006;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055 / (1 + idx * 0.2), now + 0.7);
    g.gain.setValueAtTime(0.06 / (1 + idx * 0.2), now + durationSec * 0.75);
    g.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    lfo.start(now);
    osc.stop(endTime);
    lfo.stop(endTime);
  });

  // 2. Accelerating then reversing arcane clockwork ticks (Eye of Agamotto time scrub)
  const tickCount = 16;
  for (let i = 0; i < tickCount; i++) {
    const frac = i / tickCount;
    // Cluster faster in middle (time scrubbing), ease out at end
    const eased = Math.pow(frac, 0.78) * 0.72 + 0.06;
    const t = now + durationSec * eased;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const basePitch = 980 + Math.sin(frac * Math.PI) * 1100;
    osc.frequency.setValueAtTime(basePitch, t);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.55, t + 0.07);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.065, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // 3. Mirror Dimension glass shimmer & convergence chime
  const shimmerTime = now + durationSec * 0.68;
  [1318.51, 1479.98, 1975.53, 2637.02].forEach((freq, idx) => {
    const t = shimmerTime + idx * 0.07;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, Math.min(endTime, t + 1.2));
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(Math.min(endTime, t + 1.25));
  });
}

/**
 * Start procedural warp audio for the chosen teleportation machine.
 * Safe in all environments — degrades silently if Web Audio is unavailable or blocked.
 */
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
    master.gain.setValueAtTime(initiallyMuted ? 0 : 0.72, ctx.currentTime);
    master.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const durationSec = Math.max(2, durationMs / 1000);
    if (method === 'delorean') {
      scheduleDelorean(ctx, master, durationSec);
    } else if (method === 'tardis') {
      scheduleTardis(ctx, master, durationSec);
    } else {
      scheduleTimeStone(ctx, master, durationSec);
    }
  } catch {
    return noop;
  }

  return {
    setMuted(muted: boolean) {
      if (!ctx || !master || stopped) return;
      try {
        master.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.04);
      } catch {
        // Ignore if context already closed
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
        }, 180);
      } catch {
        c.close().catch(() => {});
      }
    },
  };
}
