// Small choices remembered on this device.
import { PROGRESSIONS } from './progressions.js';

const STORE = 'accords:reglages';
export const BPM = { min: 40, max: 220 };
const okBpm = n => Number.isInteger(n) && n >= BPM.min && n <= BPM.max;

const FIELDS = {
  progression: ['pop', v => PROGRESSIONS.some(p => p.id === v)],
  bpm: [90, okBpm],
  metronome: [90, okBpm],
  beats: [4, v => [2, 3, 4, 6].includes(v)],
  capo: [0, v => Number.isInteger(v) && v >= 0 && v <= 9],
};

export function loadSettings(storage) {
  let data = null;
  try { data = JSON.parse(storage.getItem(STORE)); } catch { /* defaults */ }
  return Object.fromEntries(Object.entries(FIELDS).map(([k, [fallback, ok]]) => [k, ok(data?.[k]) ? data[k] : fallback]));
}

export function saveSettings(storage, settings) {
  try { storage.setItem(STORE, JSON.stringify(settings)); } catch { /* not remembered */ }
}
