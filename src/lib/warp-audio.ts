/**
 * Procedural Web Audio synthesizer for WarpBnB's 3-Act Photorealistic Warp & Arrival Worlds.
 *
 * Part 1 — Departure & Optical Breach Audio (startWarpAudio):
 *   - DeLorean: deep turbine acceleration -> flux harmonic whine -> electric arcs -> 88 MPH sonic boom
 *   - TARDIS: iconic 4-pulse rhythmic "vworp-vworp" wheeze-groan + swirling cosmic drone + arrival chime
 *   - Time Stone: resonant Tibetan-bowl harmonic pad, arcane clockwork ticks, Mirror Dimension glass chimes
 *
 * Part 2 — Living Arrival World Ambience (startEraAmbience):
 *   - Gentle, realistic procedural ambient beds (Martian wind, underwater currents, Tokyo neon rain,
 *     Lascaux campfire crackle, Atlantic ocean swells, palace breeze, space station hum) that fade in
 *     smoothly upon arrival.
 */
import type { TeleportationMethodId } from '../components/warp/types';
import type { EraAmbienceKind } from './era-worlds';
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

function createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
    b6 = white * 0.115926;
  }
  return buffer;
}

function scheduleDelorean(ctx: AudioContext, master: GainNode, durationSec: number) {
  const now = ctx.currentTime;
  const peakTime = now + durationSec * 0.54; // 88 MPH breakthrough
  const endTime = now + durationSec;

  // 1. Deep V6/turbine acceleration sweep
  const engineOsc = ctx.createOscillator();
  const engineSub = ctx.createOscillator();
  const engineFilter = ctx.createBiquadFilter();
  const engineGain = ctx.createGain();

  engineOsc.type = 'sawtooth';
  engineSub.type = 'triangle';
  engineOsc.frequency.setValueAtTime(56, now);
  engineOsc.frequency.exponentialRampToValueAtTime(148, now + durationSec * 0.30);
  engineOsc.frequency.exponentialRampToValueAtTime(270, peakTime);
  engineOsc.frequency.exponentialRampToValueAtTime(64, endTime);

  engineSub.frequency.setValueAtTime(30, now);
  engineSub.frequency.exponentialRampToValueAtTime(98, peakTime);
  engineSub.frequency.exponentialRampToValueAtTime(32, endTime);

  engineFilter.type = 'lowpass';
  engineFilter.Q.value = 3.2;
  engineFilter.frequency.setValueAtTime(190, now);
  engineFilter.frequency.exponentialRampToValueAtTime(1800, peakTime);
  engineFilter.frequency.exponentialRampToValueAtTime(180, endTime);

  engineGain.gain.setValueAtTime(0.001, now);
  engineGain.gain.linearRampToValueAtTime(0.16, now + 0.4);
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

  // 2. Flux capacitor harmonic whine
  const fluxA = ctx.createOscillator();
  const fluxB = ctx.createOscillator();
  const fluxGain = ctx.createGain();

  fluxA.type = 'sine';
  fluxB.type = 'triangle';
  fluxA.frequency.setValueAtTime(290, now);
  fluxA.frequency.exponentialRampToValueAtTime(1520, peakTime);
  fluxB.frequency.setValueAtTime(295, now);
  fluxB.frequency.exponentialRampToValueAtTime(1555, peakTime);

  fluxGain.gain.setValueAtTime(0.001, now);
  fluxGain.gain.linearRampToValueAtTime(0.05, now + 0.9);
  fluxGain.gain.linearRampToValueAtTime(0.13, peakTime);
  fluxGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 0.35);

  fluxA.connect(fluxGain);
  fluxB.connect(fluxGain);
  fluxGain.connect(master);
  fluxA.start(now);
  fluxB.start(now);
  fluxA.stop(peakTime + 0.4);
  fluxB.stop(peakTime + 0.4);

  // 3. Electric arc crackles
  const noiseBuf = createNoiseBuffer(ctx, 0.25);
  [0.24, 0.36, 0.45, 0.50].forEach((ratio, i) => {
    const t = now + durationSec * ratio;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400 + i * 680;
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.15);
  });

  // 4. 88 MPH Sonic Boom + Optical Singularity Tear
  const boomOsc = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boomOsc.type = 'sine';
  boomOsc.frequency.setValueAtTime(155, peakTime);
  boomOsc.frequency.exponentialRampToValueAtTime(26, peakTime + 0.95);
  boomGain.gain.setValueAtTime(0.001, peakTime);
  boomGain.gain.linearRampToValueAtTime(0.42, peakTime + 0.025);
  boomGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 1.3);
  boomOsc.connect(boomGain);
  boomGain.connect(master);
  boomOsc.start(peakTime);
  boomOsc.stop(peakTime + 1.35);

  const tearBuf = createNoiseBuffer(ctx, 1.4);
  const tearSrc = ctx.createBufferSource();
  tearSrc.buffer = tearBuf;
  const tearFilter = ctx.createBiquadFilter();
  tearFilter.type = 'bandpass';
  tearFilter.Q.value = 1.5;
  tearFilter.frequency.setValueAtTime(3400, peakTime);
  tearFilter.frequency.exponentialRampToValueAtTime(220, peakTime + 1.1);
  const tearGain = ctx.createGain();
  tearGain.gain.setValueAtTime(0.001, peakTime);
  tearGain.gain.linearRampToValueAtTime(0.24, peakTime + 0.04);
  tearGain.gain.exponentialRampToValueAtTime(0.001, peakTime + 1.25);
  tearSrc.connect(tearFilter);
  tearFilter.connect(tearGain);
  tearGain.connect(master);
  tearSrc.start(peakTime);
  tearSrc.stop(peakTime + 1.3);

  // 5. Warm cinematic arrival resolution swell
  const arrivalTime = now + durationSec * 0.72;
  [261.63, 392.0, 523.25, 659.25].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, arrivalTime);
    g.gain.setValueAtTime(0.001, arrivalTime);
    g.gain.linearRampToValueAtTime(0.04, arrivalTime + 0.3);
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

  // 1. Deep cosmic nebula drone
  const padA = ctx.createOscillator();
  const padB = ctx.createOscillator();
  const padFilter = ctx.createBiquadFilter();
  const padGain = ctx.createGain();

  padA.type = 'sawtooth';
  padB.type = 'triangle';
  padA.frequency.setValueAtTime(73.42, now);
  padB.frequency.setValueAtTime(110.0, now);
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(210, now);
  padFilter.frequency.linearRampToValueAtTime(620, now + durationSec * 0.5);
  padFilter.frequency.linearRampToValueAtTime(240, endTime);
  padFilter.Q.value = 2.2;

  padGain.gain.setValueAtTime(0.001, now);
  padGain.gain.linearRampToValueAtTime(0.1, now + 0.5);
  padGain.gain.setValueAtTime(0.1, endTime - 0.8);
  padGain.gain.exponentialRampToValueAtTime(0.001, endTime);

  padA.connect(padFilter);
  padB.connect(padFilter);
  padFilter.connect(padGain);
  padGain.connect(master);
  padA.start(now);
  padB.start(now);
  padA.stop(endTime);
  padB.stop(endTime);

  // 2. Signature 4-pulse rhythmic "vworp-vworp" wheeze-groan
  const noiseBuf = createNoiseBuffer(ctx, 1.2);
  [0.04, 0.24, 0.44, 0.65].forEach((ratio, idx) => {
    const t = now + durationSec * ratio;
    const pulseLen = 0.98;
    const peak = t + pulseLen * 0.42;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 6.2;
    bp.frequency.setValueAtTime(310, t);
    bp.frequency.exponentialRampToValueAtTime(900, peak);
    bp.frequency.exponentialRampToValueAtTime(230, t + pulseLen);

    const groan = ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(142 - idx * 4, t);
    groan.frequency.exponentialRampToValueAtTime(206, peak);
    groan.frequency.exponentialRampToValueAtTime(90, t + pulseLen);

    const groanFilter = ctx.createBiquadFilter();
    groanFilter.type = 'bandpass';
    groanFilter.Q.value = 4.0;
    groanFilter.frequency.setValueAtTime(400, t);
    groanFilter.frequency.exponentialRampToValueAtTime(820, peak);
    groanFilter.frequency.exponentialRampToValueAtTime(260, t + pulseLen);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.15, peak);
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

  // 3. Crystalline arrival landing chord
  const landTime = now + durationSec * 0.78;
  [293.66, 440, 587.33, 880].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, landTime);
    g.gain.setValueAtTime(0.001, landTime);
    g.gain.linearRampToValueAtTime(0.042, landTime + 0.28);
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

  // 1. Resonant mystic harmonic chord
  [164.81, 246.94, 369.99, 493.88, 739.99].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.016, now + durationSec * 0.62);
    osc.frequency.exponentialRampToValueAtTime(freq, endTime);

    lfo.type = 'sine';
    lfo.frequency.value = 3.0 + idx * 0.6;
    lfoGain.gain.value = freq * 0.005;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.052 / (1 + idx * 0.2), now + 0.6);
    g.gain.setValueAtTime(0.056 / (1 + idx * 0.2), now + durationSec * 0.72);
    g.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    lfo.start(now);
    osc.stop(endTime);
    lfo.stop(endTime);
  });

  // 2. Arcane clockwork ticks scrubbing time
  const tickCount = 15;
  for (let i = 0; i < tickCount; i++) {
    const frac = i / tickCount;
    const eased = Math.pow(frac, 0.78) * 0.68 + 0.06;
    const t = now + durationSec * eased;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const basePitch = 960 + Math.sin(frac * Math.PI) * 1050;
    osc.frequency.setValueAtTime(basePitch, t);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.55, t + 0.065);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  // 3. Mirror Dimension crystalline convergence chimes
  const shimmerTime = now + durationSec * 0.65;
  [1318.51, 1479.98, 1975.53, 2637.02].forEach((freq, idx) => {
    const t = shimmerTime + idx * 0.07;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, Math.min(endTime, t + 1.2));
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(Math.min(endTime, t + 1.25));
  });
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
    master.gain.setValueAtTime(initiallyMuted ? 0 : 0.68, ctx.currentTime);
    master.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const durationSec = Math.max(2, durationMs / 1000);
    if (method === 'delorean') scheduleDelorean(ctx, master, durationSec);
    else if (method === 'tardis') scheduleTardis(ctx, master, durationSec);
    else scheduleTimeStone(ctx, master, durationSec);
  } catch {
    return noop;
  }

  return {
    setMuted(muted: boolean) {
      if (!ctx || !master || stopped) return;
      try {
        master.gain.setTargetAtTime(muted ? 0 : 0.68, ctx.currentTime, 0.04);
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
        }, 180);
      } catch {
        c.close().catch(() => {});
      }
    },
  };
}

/**
 * Start a subtle, continuous procedural ambient soundscape tailored to the destination era
 * once the user arrives inside the living 3D world.
 */
export function startEraAmbience(
  kind: EraAmbienceKind,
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
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(initiallyMuted ? 0.0001 : 0.32, ctx.currentTime + 1.8);
    master.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = createPinkNoiseBuffer(ctx, 4.0);
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    if (kind === 'underwater') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.6;
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 140;
    } else if (kind === 'cyber-rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1450;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.25;
      lfoGain.gain.value = 220;
    } else if (kind === 'cave-fire') {
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 1.4;
      lfo.frequency.value = 0.9;
      lfoGain.gain.value = 240;
    } else if (kind === 'space-station' || kind === 'desert-hum') {
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      filter.Q.value = 3.0;
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 40;
    } else {
      // mars-wind, ocean-deck, palace-breeze, jungle-night, city-night
      filter.type = 'bandpass';
      filter.frequency.value = 460;
      filter.Q.value = 1.6;
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 210;
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.48;
    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);

    // Subtle tonal harmonic bed underneath
    const bedFreq =
      kind === 'underwater' ? 98.0
      : kind === 'cyber-rain' ? 110.0
      : kind === 'space-station' ? 65.41
      : kind === 'jungle-night' ? 130.81
      : 82.41;

    const drone = ctx.createOscillator();
    const droneGain = ctx.createGain();
    drone.type = 'sine';
    drone.frequency.value = bedFreq;
    droneGain.gain.value = 0.08;
    drone.connect(droneGain);
    droneGain.connect(master);

    noiseSrc.start();
    lfo.start();
    drone.start();
  } catch {
    return noop;
  }

  return {
    setMuted(muted: boolean) {
      if (!ctx || !master || stopped) return;
      try {
        master.gain.setTargetAtTime(muted ? 0.0001 : 0.32, ctx.currentTime, 0.15);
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
        m.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
        window.setTimeout(() => {
          c.close().catch(() => {});
        }, 320);
      } catch {
        c.close().catch(() => {});
      }
    },
  };
}
