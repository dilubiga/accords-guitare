// Ear training: intervals and chord types to recognize.
import { parseChord, pitchClass } from './theory.js';

const INTERVALS = [
  ['Seconde mineure', 1], ['Seconde majeure', 2, true], ['Tierce mineure', 3], ['Tierce majeure', 4, true],
  ['Quarte juste', 5], ['Triton', 6], ['Quinte juste', 7, true], ['Sixte mineure', 8],
  ['Sixte majeure', 9], ['Septième mineure', 10], ['Septième majeure', 11], ['Octave', 12, true],
].map(([name, semis, easy = false]) => ({ name, semis, easy }));

const CHORDS = [
  ['Majeur', '', true], ['Mineur', 'm', true], ['Diminué (dim)', 'dim', true], ['Augmenté (aug)', 'aug'],
  ['Septième (7)', '7', true], ['Septième majeure (maj7)', 'maj7'], ['Mineur septième (m7)', 'm7'],
  ['Demi-diminué (m7b5)', 'm7b5'], ['sus2', 'sus2'], ['sus4', 'sus4'],
].map(([name, quality, easy = false]) => ({ name, quality, easy }));

const ALL = { intervals: INTERVALS, chords: CHORDS };
export const choices = (kind, level) => ALL[kind].filter(c => level === 'full' || c.easy);

export function notesFor(choice, root) {
  if (choice.semis) return [root, root + choice.semis];
  const c = parseChord(`C${choice.quality}`);
  return c.tones.map(t => (t.pc - pitchClass('C') + 12) % 12).sort((a, b) => a - b).map(s => root + s);
}

export function nextQuestion(kind, level, previous = null, random = Math.random) {
  const list = choices(kind, level);
  for (;;) {
    const q = { answer: list[Math.floor(random() * list.length)], root: 48 + Math.floor(random() * 12) };
    if (!previous || q.answer !== previous.answer || q.root !== previous.root) return q;
  }
}
