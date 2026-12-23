// Pure helpers for the UI.
import { QUALITIES, parseChord } from './theory.js';

const ROOTS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NAMES = ROOTS.flatMap(r => QUALITIES.map(q => r + q));
const FRENCH = [['sol', 'G'], ['do', 'C'], ['ré', 'D'], ['re', 'D'], ['mi', 'E'], ['fa', 'F'], ['la', 'A'], ['si', 'B']];

function normalize(prefix) {
  let s = prefix.trim().replace(/\s+/g, '').replace(/♭/g, 'b').replace(/♯/g, '#');
  const low = s.toLowerCase();
  for (const [word, letter] of FRENCH) {
    if (low.startsWith(word)) return letter + s.slice(word.length);
  }
  if (!/^[a-g]/i.test(s)) return null;
  return s[0].toUpperCase() + s.slice(1);
}

export function suggest(prefix, limit = 8) {
  const p = normalize(prefix || '');
  if (!p) return [];
  const hits = NAMES.filter(n => n.startsWith(p));
  hits.sort((a, b) => (a === p ? -1 : b === p ? 1 : a.length - b.length));
  return hits.slice(0, limit);
}

// 'empty' | 'chord' | 'partial' (could still become a chord) | 'unknown'
export function inputStatus(text) {
  const t = (text || '').trim();
  if (!t) return 'empty';
  if (parseChord(t)) return 'chord';
  if (t.endsWith('/') && parseChord(t.slice(0, -1))) return 'partial';
  if (suggest(t).length > 0) return 'partial';
  return 'unknown';
}
