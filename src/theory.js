// Chord theory: parse a chord name and spell its notes.

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
const DEGREE_SEMIS = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 };

// Canonical qualities and their formulas; '?' marks an optional tone.
const FORMULAS = {
  '': '1 3 5',
  m: '1 b3 5',
  7: '1 3 5? b7',
  maj7: '1 3 5? 7',
  m7: '1 b3 5? b7',
  m7b5: '1 b3 b5 b7',
  dim: '1 b3 b5',
  dim7: '1 b3 b5 bb7',
  aug: '1 3 #5',
  sus2: '1 2 5',
  sus4: '1 4 5',
  '7sus4': '1 4 5? b7',
  6: '1 3 5? 6',
  m6: '1 b3 5? 6',
  9: '1 3 5? b7 9',
  m9: '1 b3 5? b7 9',
  maj9: '1 3 5? 7 9',
  add9: '1 3 5? 9',
  11: '1 5? b7 9? 11',
  13: '1 3 5? b7 9? 13',
  '7b9': '1 3 5? b7 b9',
  '7#9': '1 3 5? b7 #9',
  mMaj7: '1 b3 5? 7',
  5: '1 5',
};

export const QUALITIES = [
  '', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim', 'dim7', 'aug', 'sus2', 'sus4', '7sus4',
  '6', 'm6', '9', 'm9', 'maj9', 'add9', '11', '13', '7b9', '7#9', 'mMaj7', '5',
];

const ALIASES = {
  maj: '', min: 'm', '-': 'm',
  'δ': 'maj7', 'δ7': 'maj7', ma7: 'maj7',
  min7: 'm7', '-7': 'm7',
  'ø': 'm7b5', 'ø7': 'm7b5', '-7b5': 'm7b5', min7b5: 'm7b5',
  '°': 'dim', o: 'dim', '°7': 'dim7', o7: 'dim7',
  '+': 'aug',
  mm7: 'mMaj7', 'm(maj7)': 'mMaj7', minmaj7: 'mMaj7',
  sus: 'sus4',
};

const LOWER_LOOKUP = new Map();
for (const q of QUALITIES) LOWER_LOOKUP.set(q.toLowerCase(), q);
for (const [alias, q] of Object.entries(ALIASES)) LOWER_LOOKUP.set(alias, q);

const FRENCH = [['sol', 'G'], ['do', 'C'], ['ré', 'D'], ['re', 'D'], ['mi', 'E'], ['fa', 'F'], ['la', 'A'], ['si', 'B']];

function lookupQuality(q) {
  if (q === 'M') return '';
  if (q === 'M7') return 'maj7';
  const found = LOWER_LOOKUP.get(q.toLowerCase());
  return found === undefined ? null : found;
}

// Reads a note at the start of s. Returns { note, rest } or null.
function readNote(s, french) {
  let letter = null;
  let rest = s;
  if (french) {
    const low = s.toLowerCase();
    for (const [word, l] of FRENCH) {
      if (low.startsWith(word)) { letter = l; rest = s.slice(word.length); break; }
    }
  } else if (/^[a-g]/i.test(s)) {
    letter = s[0].toUpperCase();
    rest = s.slice(1);
  }
  if (!letter) return null;
  const acc = /^(#|b)?/.exec(rest)[0];
  return { note: letter + acc, rest: rest.slice(acc.length) };
}

export function pitchClass(note) {
  const base = NATURAL_PC[LETTERS.indexOf(note[0])];
  let pc = base;
  for (const ch of note.slice(1)) pc += ch === '#' ? 1 : -1;
  return ((pc % 12) + 12) % 12;
}

function parseInterval(text) {
  const optional = text.endsWith('?');
  const body = optional ? text.slice(0, -1) : text;
  const m = /^(b*|#*)(\d+)$/.exec(body);
  const degree = Number(m[2]);
  const shift = m[1].startsWith('#') ? m[1].length : -m[1].length;
  return { interval: body, degree, semis: DEGREE_SEMIS[degree] + shift, optional };
}

function spell(root, degree, pc) {
  const idx = (LETTERS.indexOf(root[0]) + degree - 1) % 7;
  const diff = ((pc - NATURAL_PC[idx] + 18) % 12) - 6;
  return LETTERS[idx] + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
}

function tryParse(s, french) {
  const r = readNote(s, french);
  if (!r) return null;
  let qualityText = r.rest;
  let bass = null;
  const slash = qualityText.indexOf('/');
  if (slash >= 0) {
    const b = readNote(qualityText.slice(slash + 1), false) || readNote(qualityText.slice(slash + 1), true);
    if (!b || b.rest !== '') return null;
    bass = b.note;
    qualityText = qualityText.slice(0, slash);
  }
  const quality = lookupQuality(qualityText);
  if (quality === null) return null;
  const root = r.note;
  const rootPc = pitchClass(root);
  const tones = FORMULAS[quality].split(' ').map(parseInterval).map(i => {
    const pc = (rootPc + i.semis) % 12;
    return { interval: i.interval, pc, note: spell(root, i.degree, pc), optional: i.optional };
  });
  return { name: root + quality + (bass ? '/' + bass : ''), root, quality, bass, tones };
}

export function parseChord(text) {
  if (typeof text !== 'string') return null;
  const s = text.trim().replace(/\s+/g, '').replace(/♭/g, 'b').replace(/♯/g, '#');
  if (!s) return null;
  return tryParse(s, true) || tryParse(s, false);
}
