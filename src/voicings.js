// Find and rank playable shapes for a chord in a given tuning (standard by default).
import { pitchClass } from './theory.js';
import { assignFingers } from './fingering.js';

export const MIDI = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4
const MAX_FRET = 15;
const WINDOW = 4;
const LABEL_BY_SEMIS = ['1', 'b9', '9', 'b3', '3', '11', '#11', '5', '#5', '6', 'b7', '7'];

export function fretsToString(frets) {
  return frets.map(f => (f === null ? 'x' : f >= 10 ? `(${f})` : String(f))).join('');
}

function baseFretOf(frets) {
  const pressed = frets.filter(f => f !== null && f > 0);
  if (pressed.length === 0) return 1;
  const min = Math.min(...pressed);
  const max = Math.max(...pressed);
  const hasOpen = frets.includes(0);
  if (min <= 1 || (hasOpen && max <= WINDOW)) return 1;
  return min;
}

// Lower is better: how awkward or incomplete a shape is.
function penalty(frets, missingOptional, baseFret) {
  const pressed = frets.filter(f => f !== null && f > 0);
  const span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
  const played = frets.map((f, i) => (f === null ? -1 : i)).filter(i => i >= 0);
  const mutes = 6 - played.length;
  let innerMutes = 0;
  for (let i = played[0] + 1; i < played[played.length - 1]; i++) if (frets[i] === null) innerMutes++;
  let p = missingOptional;
  p += span >= 3 ? 2 : span === 2 ? 0.5 : 0;
  if (frets.includes(0) && pressed.length && Math.max(...pressed) >= WINDOW) p += 2;
  p += 0.4 * mutes + innerMutes;
  p += 0.12 * baseFret;
  return p;
}

// First page: spread shapes along the neck (at most 2 per 3-fret zone, then up to 3).
const PAGE = 8;
function spread(sorted) {
  const zone = v => Math.floor((v.baseFret - 1) / 3);
  const page = [];
  const counts = {};
  for (const limit of [2, 3]) {
    for (const v of sorted) {
      if (page.length >= PAGE) break;
      if (page.includes(v) || (counts[zone(v)] || 0) >= limit) continue;
      page.push(v);
      counts[zone(v)] = (counts[zone(v)] || 0) + 1;
    }
  }
  const byRank = (a, b) => sorted.indexOf(a) - sorted.indexOf(b);
  page.sort(byRank);
  return [...page, ...sorted.filter(v => !page.includes(v))];
}

function mutesOk(frets) {
  const played = frets.map((f, i) => (f === null ? -1 : i)).filter(i => i >= 0);
  const first = played[0];
  const last = played[played.length - 1];
  const inner = [];
  for (let i = first + 1; i < last; i++) if (frets[i] === null) inner.push(i);
  return inner.length === 0 || (inner.length === 1 && inner[0] === first + 1);
}

export function findVoicings(chord, midi = MIDI, maxFret = MAX_FRET) {
  const rootPc = pitchClass(chord.root);
  const bassPc = chord.bass ? pitchClass(chord.bass) : null;
  const chordPcs = new Set(chord.tones.map(t => t.pc));
  const allowed = new Set(chordPcs);
  if (bassPc !== null) allowed.add(bassPc);
  const required = chord.tones.filter(t => !t.optional).map(t => t.pc);
  const optional = chord.tones.filter(t => t.optional).map(t => t.pc);
  const minPlayed = chord.quality === '5' ? 2 : 3;
  const labelOf = pc => {
    const tone = chord.tones.find(t => t.pc === pc);
    return tone ? tone.interval : LABEL_BY_SEMIS[(pc - rootPc + 12) % 12];
  };

  const seen = new Map();
  for (let start = 1; start + WINDOW - 1 <= maxFret; start++) {
    const options = midi.map(open => {
      const opts = [null];
      if (allowed.has(open % 12)) opts.push(0);
      for (let f = start; f < start + WINDOW; f++) if (allowed.has((open + f) % 12)) opts.push(f);
      return opts;
    });
    const frets = new Array(6);
    const walk = s => {
      if (s === 6) { consider(frets.slice()); return; }
      for (const f of options[s]) { frets[s] = f; walk(s + 1); }
    };
    walk(0);
  }

  function consider(frets) {
    const key = fretsToString(frets);
    if (seen.has(key)) return;
    const played = [];
    frets.forEach((f, i) => { if (f !== null) played.push(i); });
    if (played.length < minPlayed) return;
    const pcs = played.map(i => (midi[i] + frets[i]) % 12);
    const lowPc = pcs[0];
    if (bassPc !== null) {
      if (lowPc !== bassPc) return;
      if (!chordPcs.has(bassPc) && pcs.slice(1).includes(bassPc)) return;
    }
    const present = new Set(pcs);
    if (!required.every(pc => present.has(pc))) return;
    if (!mutesOk(frets)) return;
    const pressedFrets = frets.filter(f => f !== null && f > 0);
    if (frets.includes(0) && pressedFrets.length && Math.max(...pressedFrets) > WINDOW) return;
    const fing = assignFingers(frets);
    if (!fing) return;
    const baseFret = baseFretOf(frets);
    seen.set(key, {
      frets,
      fingers: fing.fingers,
      barre: fing.barre,
      baseFret,
      intervals: frets.map((f, i) => (f === null ? null : labelOf((midi[i] + f) % 12))),
      rank: [
        lowPc === (bassPc ?? rootPc) ? 0 : 1,
        penalty(frets, optional.filter(pc => !present.has(pc)).length, baseFret),
      ],
    });
  }

  const all = [...seen.values()];
  // Drop a shape when another one keeps its bass and its frets and only adds pressed notes.
  const low = v => v.frets.findIndex(f => f !== null);
  const isSubset = (a, b) => a !== b && low(a) === low(b)
    && a.frets.every((f, i) => (f === null ? b.frets[i] === null || b.frets[i] > 0 : f === b.frets[i]));
  const sorted = all
    .filter(a => !all.some(b => isSubset(a, b)))
    .sort((a, b) => {
      for (let k = 0; k < a.rank.length; k++) if (a.rank[k] !== b.rank[k]) return a.rank[k] - b.rank[k];
      return 0;
    })
    .map(({ rank, ...v }) => v);
  return spread(sorted);
}
