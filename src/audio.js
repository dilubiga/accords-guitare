// Plucked-string synthesis (Karplus-Strong into a pre-computed buffer).
import { MIDI } from './voicings.js';

let ctx = null;
const cache = new Map();

// One plucked note as raw samples, and the speed at which to play them.
export function synth(freq, rate) {
  const out = new Float32Array(Math.floor(rate * 2.2));
  const period = Math.max(2, Math.round(rate / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < out.length; i++) {
    const next = (idx + 1) % period;
    const v = 0.996 * 0.5 * (ring[idx] + ring[next]);
    out[i] = ring[idx];
    ring[idx] = v;
    idx = next;
  }
  // The loop holds a whole number of samples and averaging shortens it by half a sample,
  // so its pitch is slightly off: the playing speed makes up the difference.
  return { samples: out, speed: (freq * (period - 0.5)) / rate };
}

function pluck(freq) {
  const key = Math.round(freq * 100);
  if (!cache.has(key)) {
    const { samples, speed } = synth(freq, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    cache.set(key, { buffer, speed });
  }
  return cache.get(key);
}

export function audioContext() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Everything played through one channel stops at once when it is closed.
export function openChannel(volume = 0.22) {
  const c = audioContext();
  const master = c.createGain();
  master.gain.value = volume;
  master.connect(c.destination);
  let last = null;

  function notes(midis, at, gap, level = 1) {
    const group = c.createGain();
    group.gain.value = level;
    group.connect(master);
    let left = midis.length;
    midis.forEach((midi, k) => {
      const src = c.createBufferSource();
      const { buffer, speed } = pluck(440 * 2 ** ((midi - 69) / 12));
      src.buffer = buffer;
      src.playbackRate.value = speed;
      src.connect(group);
      src.onended = () => { if (--left === 0) group.disconnect(); };
      src.start(at + gap * k);
    });
    return group;
  }

  return {
    now: () => c.currentTime,
    notes,
    // Like a hand on the strings: a new strum silences the one before.
    strum(midis, at, level) {
      if (last) last.gain.setTargetAtTime(0, at, 0.02);
      last = notes(midis, at, 0.012, level);
    },
    click(at, accent) {
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.frequency.value = accent ? 1600 : 1000;
      env.gain.setValueAtTime(accent ? 1 : 0.6, at);
      env.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
      osc.connect(env).connect(master);
      osc.onended = () => env.disconnect();
      osc.start(at);
      osc.stop(at + 0.06);
    },
    close() { master.disconnect(); },
  };
}

let single = null;
export function playNotes(midis, gap) {
  if (!single) single = openChannel();
  audioContext();
  single.notes(midis, single.now() + 0.02, gap);
}

export const voicingNotes = (v, midi = MIDI) => v.frets.flatMap((f, i) => (f === null ? [] : [midi[i] + f]));

export function playVoicing(v, midi = MIDI) {
  playNotes(voicingNotes(v, midi), 0.04);
}

export function playScale(midis) {
  playNotes(midis, 0.32);
}
