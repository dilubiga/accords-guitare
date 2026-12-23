// Fills the guide with diagrams, necks and sounds made by the app's own code.
import { parseChord, pitchClass, QUALITIES } from './theory.js';
import { findVoicings, fretsToString } from './voicings.js';
import { renderDiagram } from './diagram.js';
import { renderNeck } from './neck.js';
import { MODE_LIST, keyInfo, scaleOf } from './keys.js';
import { bassOf, TUNINGS } from './tunings.js';
import { openChannel, playNotes, playScale, playVoicing, voicingNotes } from './audio.js';
import { CHORD_NAMES, INTERVALS, MODES_BY_COLOR, FIFTHS, capoTable } from './guide-data.js';

const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};
const playButton = (label, onclick) => {
  const b = el('button', { className: 'play', textContent: '▶', onclick });
  b.setAttribute('aria-label', label);
  return b;
};
const modeName = id => MODE_LIST.find(m => m.id === id).name;
const row = cells => el('tr', {}, ...cells.map(c => el('td', {}, c)));

// Chord diagrams
for (const f of all('[data-chord]')) {
  const name = f.dataset.chord;
  const shapes = findVoicings(parseChord(name));
  const v = shapes.find(s => fretsToString(s.frets) === f.dataset.shape) || shapes[0];
  const art = el('div', { innerHTML: renderDiagram(v, f.dataset.show || 'intervals') });
  const head = el('div', { className: 'ex-head' }, el('strong', { textContent: name }), playButton(`Écouter ${name}`, () => playVoicing(v)));
  f.prepend(head, art.firstChild);
}

// Necks
for (const f of all('[data-neck]')) {
  const [note, mode] = f.dataset.neck.split(' ');
  const scale = scaleOf(keyInfo(pitchClass(note), mode, false), 'penta' in f.dataset);
  const bass = 'bass' in f.dataset;
  const { midi, strings } = bass ? bassOf(TUNINGS[0]) : TUNINGS[0];
  f.prepend(el('div', { className: 'neck-wrap', innerHTML: renderNeck(scale, f.dataset.show || 'fingers', midi, strings, bass ? 15 : 12), tabIndex: 0 }));
  f.querySelector('figcaption').prepend(playButton('Écouter la gamme', () => playScale(scale.midis.map(m => (bass ? m - 12 : m)))));
}

// Chord sequences, one bar each, played once
let channel = null;
function playSequence(names) {
  if (channel) channel.close();
  channel = openChannel();
  const start = channel.now() + 0.08;
  names.forEach((n, bar) => {
    const notes = voicingNotes(findVoicings(parseChord(n))[0]);
    for (let beat = 0; beat < 4; beat++) channel.strum(notes, start + (bar * 4 + beat) * 0.55, beat ? 0.5 : 1);
  });
}
for (const b of all('[data-play]')) {
  const names = b.dataset.play.split(' ');
  b.classList.add('seq');
  b.append(playButton(`Écouter ${names.join(', ')}`, () => playSequence(names)), ...names.map(n => el('span', { textContent: n })));
}

// Intervals
$('intervals').append(...INTERVALS.map(i => row([
  playButton(`Écouter : ${i.name}`, () => playNotes([52, 52 + i.semis], 0.6)), String(i.semis), el('b', { textContent: i.symbol }), i.name, i.song,
])));

// Chord formulas
$('formulas').append(...QUALITIES.map(q => {
  const c = parseChord(`C${q}`);
  const [name, mood] = CHORD_NAMES[q];
  return row([playButton(`Écouter C${q}`, () => playVoicing(findVoicings(c)[0])), el('b', { textContent: `C${q}` }), name, c.tones.map(t => t.interval).join(' '), c.tones.map(t => t.note).join(' '), mood]);
}));

// Circle of fifths and the chords of the chosen key
const FUNCTIONS = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];
let chosen = 0;
function drawCircle() {
  const at = (i, r) => [200 + r * Math.sin((i * Math.PI) / 6), 200 - r * Math.cos((i * Math.PI) / 6)];
  const out = ['<svg viewBox="0 0 400 400" role="group" aria-label="Cycle des quintes">'];
  FIFTHS.forEach((k, i) => {
    const near = i === chosen ? 'here' : [1, 11].includes((i - chosen + 12) % 12) ? 'near' : '';
    const [x, y] = at(i, 150); const [a, b] = at(i, 95); const [c, d] = at(i, 188);
    out.push(`<g class="${near}" data-i="${i}" tabindex="0" role="button" aria-label="${k.major} majeur"><circle cx="${x}" cy="${y}" r="26"/><text x="${x}" y="${y + 6}" font-size="18">${k.major}</text>`
      + `<circle cx="${a}" cy="${b}" r="20"/><text x="${a}" y="${b + 5}" font-size="13">${k.minor}</text></g><text class="sig" x="${c}" y="${d + 4}" font-size="11">${k.signature}</text>`);
  });
  out.push('</svg>');
  $('circle').innerHTML = out.join('');
  for (const g of $('circle').querySelectorAll('g')) {
    const pickIt = () => { chosen = Number(g.dataset.i); drawCircle(); $('circle').querySelector(`[data-i="${chosen}"]`).focus({ preventScroll: true }); };
    g.onclick = pickIt;
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickIt(); } };
  }
  const info = keyInfo(FIFTHS[chosen].pc, 'major', false);
  const sevenths = keyInfo(FIFTHS[chosen].pc, 'major', true);
  $('key-title').textContent = `Les accords de ${info.tonic} majeur`;
  $('key-chords').replaceChildren(...info.chords.map((c, i) => {
    const b = el('button', { onclick: () => playVoicing(findVoicings(parseChord(c.name))[0]) }, el('small', { textContent: c.degree }), c.name, el('small', { textContent: sevenths.chords[i].name }));
    b.className = FUNCTIONS[i];
    return b;
  }));
}
drawCircle();

// Modes, all from C so that only the color changes
let mode = 'lydian';
function drawModes() {
  $('mode-rows').replaceChildren(...MODES_BY_COLOR.map(m => {
    const info = keyInfo(0, m.id, false);
    const formula = el('span');
    info.intervals.forEach(x => formula.append(el(x === m.mark ? 'mark' : 'span', { textContent: x }), ' '));
    const tr = row([
      playButton(`Écouter ${modeName(m.id)}`, () => { mode = m.id; drawModes(); playScale(info.midis); }),
      el('b', { textContent: modeName(m.id) }), formula, m.mood, m.vamp.map(i => info.chords[i].name).join(' – '),
    ]);
    tr.className = m.id === mode ? 'on' : '';
    return tr;
  }));
  const info = keyInfo(0, mode, false);
  $('mode-title').textContent = `Do ${modeName(mode).toLowerCase()} : ${info.scale.join(' ')}`;
  $('mode-neck').innerHTML = renderNeck(info, 'intervals');
}
drawModes();

// Capo
const SHAPES = ['E', 'G', 'A', 'C', 'D'];
$('capo-table').append(
  el('tr', {}, el('th', { textContent: 'Forme' }), ...Array.from({ length: 7 }, (_, n) => el('th', { textContent: `Capo ${n + 1}` }))),
  ...capoTable(SHAPES, 7).map(r => row(r.map((c, i) => (i ? c : el('b', { textContent: c }))))),
);

$('print').onclick = () => window.print();
