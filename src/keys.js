// Keys and modes: the scale and the seven chords that belong to each.
import { pitchClass } from './theory.js';

const STORE = 'accords:tonalite';
const LETTERS = 'CDEFGAB';
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const TRIADS = ['', 'm', 'm', '', '', 'm', 'dim'];
const SEVENTHS = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const PARENTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

// Each mode is the major scale started from another degree (0 = first).
export const MODE_LIST = [
  { id: 'major', name: 'Majeur (ionien)', from: 0 },
  { id: 'minor', name: 'Mineur naturel (éolien)', from: 5 },
  { id: 'dorian', name: 'Dorien', from: 1 },
  { id: 'phrygian', name: 'Phrygien', from: 2 },
  { id: 'lydian', name: 'Lydien', from: 3 },
  { id: 'mixolydian', name: 'Mixolydien', from: 4 },
  { id: 'locrian', name: 'Locrien', from: 6 },
];
const modeById = id => MODE_LIST.find(m => m.id === id);

function majorScale(tonic) {
  return MAJOR.map((step, i) => {
    const letter = LETTERS[(LETTERS.indexOf(tonic[0]) + i) % 7];
    const diff = ((pitchClass(tonic) + step - pitchClass(letter) + 18) % 12) - 6;
    return letter + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
  });
}

export function keyInfo(pc, mode, sevenths) {
  const { from } = modeById(mode);
  const parentPc = (pc - MAJOR[from] + 12) % 12;
  // F# and Gb major are equally simple: take the one that gives the plainer tonic.
  const parent = parentPc === 6 && from !== 0 && from !== 3 ? 'Gb' : PARENTS[parentPc];
  const parentScale = majorScale(parent);
  const turn = (_, i) => (from + i) % 7;
  const scale = MAJOR.map((x, i) => parentScale[turn(x, i)]);
  const steps = MAJOR.map((x, i) => (MAJOR[turn(x, i)] - MAJOR[from] + 12) % 12);
  const intervals = steps.map((step, i) => ['b', '', '#'][step - MAJOR[i] + 1] + (i + 1));
  const chords = scale.map((note, i) => {
    const triad = TRIADS[turn(note, i)];
    const degree = triad === '' ? ROMAN[i] : ROMAN[i].toLowerCase() + (triad === 'dim' ? '°' : '');
    return { degree, name: note + (sevenths ? SEVENTHS[turn(note, i)] : triad) };
  });
  return {
    tonic: scale[0],
    parent,
    scale,
    intervals,
    midis: [...steps, 12].map(step => 48 + pc + step), // one octave up from the tonic
    hasPenta: intervals[4] === '5',
    chords,
  };
}

export const tonicName = (pc, mode) => keyInfo(pc, mode, false).tonic;

// The scale to show and play: all seven notes, or the pentatonic of the same key.
export function scaleOf(info, penta) {
  // Degrees left out: 2 and 6 in minor-type modes, 4 and 7 in major-type ones.
  const left = info.intervals[2] === 'b3' ? [1, 5] : [3, 6];
  const keep = (_, i) => !penta || !info.hasPenta || !left.includes(i % 7);
  return { scale: info.scale.filter(keep), intervals: info.intervals.filter(keep), midis: info.midis.filter(keep) };
}

export function loadKey(storage) {
  try {
    const k = JSON.parse(storage.getItem(STORE));
    if (Number.isInteger(k.pc) && k.pc >= 0 && k.pc < 12 && modeById(k.mode)) {
      return { pc: k.pc, mode: k.mode, sevenths: k.sevenths === true, penta: k.penta === true, bass: k.bass === true };
    }
  } catch { /* fall through to the default key */ }
  return { pc: 0, mode: 'major', sevenths: false, penta: false, bass: false };
}

export function saveKey(storage, key) {
  try { storage.setItem(STORE, JSON.stringify(key)); } catch { /* not remembered */ }
}
