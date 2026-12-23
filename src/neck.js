// A whole guitar or bass neck with the notes of a scale. Highest string on top.
import { MIDI } from './voicings.js';
import { pitchClass } from './theory.js';

const FRETS = 12;
const NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const FRET_W = 50;
const NUT = 60;
const TOP = 20;
const GAP = 26;

export function neckNotes(key, midi = MIDI, frets = FRETS) {
  const byPc = new Map(key.scale.map((note, i) => [pitchClass(note), { note, interval: key.intervals[i] }]));
  const out = [];
  midi.forEach((open, string) => {
    for (let fret = 0; fret <= frets; fret++) {
      const hit = byPc.get((open + fret) % 12);
      if (hit) out.push({ string, fret, ...hit });
    }
  });
  return out;
}

export function renderNeck(key, mode, midi = MIDI, names = NAMES, frets = FRETS, capo = 0) {
  const y = s => TOP + GAP * (midi.length - 1 - s);
  const right = NUT + frets * FRET_W;
  const middle = (midi.length - 1) / 2;
  const bottom = y(0);
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${right + 12} ${bottom + 36}" class="neck" style="min-width:${Math.round((right + 12) * 0.92)}px" role="img" aria-label="Gamme sur le manche, cases 0 à ${frets}">`];
  for (const f of [3, 5, 7, 9, 15].filter(n => n <= frets)) out.push(`<circle cx="${NUT + (f - 0.5) * FRET_W}" cy="${(TOP + bottom) / 2}" r="5" fill="currentColor" fill-opacity="0.15"/>`);
  for (const s of [middle - 1, middle + 1]) out.push(`<circle cx="${NUT + (12 - 0.5) * FRET_W}" cy="${y(s)}" r="5" fill="currentColor" fill-opacity="0.15"/>`);
  out.push('<g stroke="currentColor" stroke-opacity="0.45">');
  for (let f = 1; f <= frets; f++) out.push(`<line x1="${NUT + f * FRET_W}" y1="${TOP}" x2="${NUT + f * FRET_W}" y2="${bottom}"/>`);
  for (let s = 0; s < midi.length; s++) out.push(`<line x1="${NUT}" y1="${y(s)}" x2="${right}" y2="${y(s)}"/>`);
  out.push('</g>', `<line x1="${NUT}" y1="${TOP - 1}" x2="${NUT}" y2="${bottom + 1}" stroke="currentColor" stroke-width="4"/>`);
  names.forEach((n, s) => out.push(`<text x="10" y="${y(s) + 4}" font-size="12" text-anchor="middle" fill="currentColor" fill-opacity="0.6">${n}</text>`));
  for (let f = 1; f <= frets; f++) out.push(`<text x="${NUT + (f - 0.5) * FRET_W}" y="${bottom + 28}" font-size="12" text-anchor="middle" fill="currentColor" fill-opacity="0.6">${f}</text>`);
  if (capo) out.push(`<rect class="capo" x="${NUT + (capo - 0.5) * FRET_W - 7}" y="${TOP - 13}" width="14" height="${bottom - TOP + 26}" rx="7" fill="currentColor" fill-opacity="0.55"/>`);
  for (const n of neckNotes(key, midi, frets)) {
    if (n.fret < capo) continue;
    const x = n.fret === 0 ? NUT - 24 : NUT + (n.fret - 0.5) * FRET_W;
    out.push(`<circle cx="${x}" cy="${y(n.string)}" r="11" fill="${n.interval === '1' ? '#D85A30' : '#7F77DD'}"/>`);
    out.push(`<text x="${x}" y="${y(n.string) + 4}" font-size="12" font-weight="500" text-anchor="middle" fill="#ffffff">${mode === 'intervals' ? n.interval : n.note}</text>`);
  }
  out.push('</svg>');
  return out.join('');
}
