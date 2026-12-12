/**
 * The three original stereo cues are made by scripts/warp_foley.py.
 * Each has a shared opening for the selection lifting off the page,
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

// Called by Confirm, inside the actual user gesture.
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
      // Let the release finish before returning the audio device.
      idle = window.setTimeout(() => {
        if (context !== ctx) return;
        context = undefined;
        void ctx.close().catch(() => {});
      }, 1500);
    },
  };
}
