// With a capo, a chord is played with the shape of a lower chord.
import { pitchClass } from './theory.js';

const LETTERS = 'CDEFGAB';
const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function shapeName(chord, capo) {
  if (!capo) return chord.name;
  const down = note => (pitchClass(note) - capo + 12) % 12;
  const root = ROOTS[down(chord.root)];
  if (!chord.bass) return root + chord.quality;
  // Keep the bass the same number of letters above the root, so C/E becomes B/D#.
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + LETTERS.indexOf(chord.bass[0]) - LETTERS.indexOf(chord.root[0]) + 7) % 7];
  const diff = ((down(chord.bass) - pitchClass(letter) + 18) % 12) - 6;
  const bass = Math.abs(diff) > 1 ? ROOTS[down(chord.bass)] : letter + (diff === 1 ? '#' : diff === -1 ? 'b' : '');
  return `${root}${chord.quality}/${bass}`;
}
