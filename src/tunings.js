// Guitar tunings, low string first.
const STORE = 'accords:accordage';

export const TUNINGS = [
  { id: 'standard', name: 'Standard', midi: [40, 45, 50, 55, 59, 64], strings: ['E', 'A', 'D', 'G', 'B', 'e'] },
  { id: 'drop-d', name: 'Drop D', midi: [38, 45, 50, 55, 59, 64], strings: ['D', 'A', 'D', 'G', 'B', 'e'] },
  { id: 'dadgad', name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62], strings: ['D', 'A', 'D', 'G', 'A', 'd'] },
  { id: 'half-down', name: 'Un demi-ton plus bas', midi: [39, 44, 49, 54, 58, 63], strings: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'eb'] },
  { id: 'full-down', name: 'Un ton plus bas', midi: [38, 43, 48, 53, 57, 62], strings: ['D', 'G', 'C', 'F', 'A', 'd'] },
  { id: 'open-e', name: 'Open E', midi: [40, 47, 52, 56, 59, 64], strings: ['E', 'B', 'E', 'G#', 'B', 'e'] },
  { id: 'open-g', name: 'Open G', midi: [38, 43, 50, 55, 59, 62], strings: ['D', 'G', 'D', 'G', 'B', 'd'] },
];

export const tuningById = id => TUNINGS.find(t => t.id === id) || TUNINGS[0];

// The bass that goes with a guitar tuning: its four low strings, one octave down.
export const bassOf = t => ({ midi: t.midi.slice(0, 4).map(m => m - 12), strings: t.strings.slice(0, 4) });

export function loadTuning(storage) {
  try { return tuningById(storage.getItem(STORE)); } catch { return TUNINGS[0]; }
}

export function saveTuning(storage, id) {
  try { storage.setItem(STORE, id); } catch { /* not remembered */ }
}
