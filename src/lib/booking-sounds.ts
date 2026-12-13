import { getMuteState } from './sound-effects';

let context: AudioContext | undefined;

// Unlock during a user gesture. The return chord is played later, on landing.
export function enableBookingSounds() {
  if (getMuteState() || typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
  } catch {
    // Audio is optional, including in restricted web views.
  }
}

function note(hz: number, volume: number, decay: number, endHz = hz, attack = 0.001) {
  if (!context || context.state === 'closed' || getMuteState()) return;
  const at = context.currentTime;
  const partial = context.createOscillator();
  const envelope = context.createGain();
  partial.frequency.setValueAtTime(hz, at);
  partial.frequency.exponentialRampToValueAtTime(endHz, at + decay);
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(volume, at + attack);
  envelope.gain.exponentialRampToValueAtTime(0.00001, at + decay);
  partial.connect(envelope).connect(context.destination);
  partial.start(at);
  partial.stop(at + decay);
}

export function playDialClick(stop: number) {
  enableBookingSounds();
  note(740 + stop * 42, 0.066, 0.047, 285);
  note(2360 + stop * 90, 0.032, 0.023, 1670);
}

export function playReturnChord() {
  // A soft major third with a rounded onset, just as the flower takes the weight.
  note(523.25, 0.034, 0.58, 523.25, 0.028);
  note(659.25, 0.019, 0.51, 659.25, 0.042);
}
