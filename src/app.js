import { parseChord } from './theory.js';
import { findVoicings, fretsToString } from './voicings.js';
import { renderDiagram } from './diagram.js';
import { createFavorites } from './favorites.js';
import { playVoicing, playScale, voicingNotes } from './audio.js';
import { MODE_LIST, keyInfo, scaleOf, tonicName, loadKey, saveKey } from './keys.js';
import { renderNeck } from './neck.js';
import { TUNINGS, tuningById, bassOf, loadTuning, saveTuning } from './tunings.js';
import { loadSettings, saveSettings } from './settings.js';
import { setupProgression } from './ui-progression.js';
import { setupTools } from './ui-tools.js';
import { setupEar } from './ui-ear.js';
import { parseLink } from './link.js';
import { shapeName } from './capo.js';
import { suggest, inputStatus } from './app-logic.js';

const PAGE = 8;
const $ = id => document.getElementById(id);
let storage = null;
try { storage = window.localStorage; } catch { storage = null; }
const favs = createFavorites(storage);

const state = { chord: null, voicings: [], shown: PAGE, mode: 'fingers', sel: -1, tab: 'chords' };
const key = { ...loadKey(storage), index: 0, neck: false };
const settings = loadSettings(storage);
const saveAll = () => saveSettings(storage, settings);
let tuning = loadTuning(storage);
let lastSearch = ['', null]; // what the Accords tab shows, to restore it after Tonalité

// What the strings give when nothing is pressed after the capo, and the shapes that fit there.
const openNotes = () => tuning.midi.map(m => m + settings.capo);
const shapesOf = chord => findVoicings(chord, openNotes(), Math.min(15, 19 - settings.capo));

function renderChord() {
  const { chord } = state;
  $('head').hidden = !chord;
  $('grid').replaceChildren();
  $('more').hidden = true;
  if (!chord) return;
  $('name').textContent = chord.name;
  $('notes').textContent = [chord.bass && !chord.tones.some(t => t.note === chord.bass) ? chord.bass : null, ...chord.tones.map(t => t.note)].filter(Boolean).join(' ');
  $('intervals').textContent = chord.tones.map(t => t.interval).join(' ');
  $('capo-note').hidden = !settings.capo;
  $('capo-note').textContent = settings.capo ? `Capo case ${settings.capo} : tu joues la forme de ${shapeName(chord, settings.capo)}. Dans les schémas, les cases se comptent à partir du capo.` : '';
  const chordFav = favs.has({ chord: chord.name, frets: null });
  $('fav-chord').textContent = chordFav ? '★' : '☆';
  $('fav-chord').setAttribute('aria-label', chordFav ? "Retirer l'accord des favoris" : "Ajouter l'accord aux favoris");

  if (state.voicings.length === 0) {
    $('msg').hidden = false;
    $('msg').textContent = 'Aucune position jouable trouvée pour cet accord.';
    return;
  }
  $('msg').hidden = true;
  const frag = document.createDocumentFragment();
  state.voicings.slice(0, state.shown).forEach((v, k) => frag.append(card(v, k)));
  $('grid').append(frag);
  $('more').hidden = state.shown >= state.voicings.length;
}

function card(v, k) {
  const el = document.createElement('div');
  el.className = 'card';
  const shape = fretsToString(v.frets);
  const fav = { chord: state.chord.name, frets: shape, tuning: tuning.id, capo: settings.capo };
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('span');
  label.textContent = `${k + 1} · case ${v.baseFret}`;
  const actions = document.createElement('span');
  actions.className = 'actions';
  const play = document.createElement('button');
  play.className = 'play';
  play.textContent = '▶';
  play.setAttribute('aria-label', `Écouter la position ${k + 1}`);
  play.onclick = () => playVoicing(v, openNotes());
  const star = document.createElement('button');
  const setStar = on => { star.textContent = on ? '★' : '☆'; star.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris'); };
  setStar(favs.has(fav));
  star.onclick = () => { setStar(favs.toggle(fav)); renderFavs(); };
  actions.append(play, star);
  row.append(label, actions);
  const art = document.createElement('div');
  art.innerHTML = renderDiagram(v, state.mode, tuning.strings);
  el.title = shape;
  el.append(row, art.firstChild);
  return el;
}

function show(text, pinnedShape = null) {
  if (state.tab === 'chords') lastSearch = [text, pinnedShape];
  const chord = parseChord(text);
  state.chord = chord;
  state.shown = PAGE;
  state.voicings = chord ? shapesOf(chord) : [];
  if (chord && pinnedShape) {
    const i = state.voicings.findIndex(v => fretsToString(v.frets) === pinnedShape);
    if (i > 0) state.voicings.unshift(state.voicings.splice(i, 1)[0]);
  }
  if (!chord) {
    $('msg').hidden = false;
    $('msg').textContent = text.trim() ? 'Accord inconnu' : "Tapez un nom d'accord pour voir ses positions.";
  }
  renderChord();
}

function renderSuggest() {
  const items = suggest($('q').value);
  const list = $('suggest');
  list.replaceChildren(...items.map((n, i) => {
    const li = document.createElement('li');
    li.textContent = n;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === state.sel));
    li.onmousedown = e => { e.preventDefault(); pick(n); };
    return li;
  }));
  list.hidden = items.length === 0 || (items.length === 1 && items[0] === parseChord($('q').value)?.name);
}

function pick(name) {
  $('q').value = name;
  state.sel = -1;
  setTab('chords');
  $('suggest').hidden = true;
  show(name);
}

function renderFavs() {
  const items = favs.list();
  $('favs-empty').hidden = items.length > 0;
  $('favs').replaceChildren(...items.map(f => {
    const li = document.createElement('li');
    const open = document.createElement('button');
    open.className = 'open-fav';
    open.textContent = f.chord;
    if (f.frets) {
      const s = document.createElement('span');
      s.className = 'shape';
      const t = tuningById(f.tuning);
      s.textContent = f.frets + (t.id === 'standard' ? '' : ` · ${t.name}`) + (f.capo ? ` · capo ${f.capo}` : '');
      open.append(s);
    }
    open.onclick = () => { if (f.frets) { setTuning(tuningById(f.tuning)); setCapo(f.capo || 0); } $('q').value = f.chord; setTab('chords'); show(f.chord, f.frets); };
    const del = document.createElement('button');
    del.className = 'star';
    del.textContent = '★';
    del.setAttribute('aria-label', 'Retirer des favoris');
    del.onclick = () => { favs.toggle(f); renderFavs(); if (state.chord) renderChord(); };
    li.append(open, del);
    return li;
  }));
}

const FRENCH = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

const currentScale = () => scaleOf(keyInfo(key.pc, key.mode, false), key.penta);

function drawNeck() {
  if (!key.neck) return;
  const { midi, strings } = key.bass ? bassOf(tuning) : tuning;
  $('neck').innerHTML = renderNeck(currentScale(), state.mode, midi, strings, key.bass ? 15 : 12, key.bass ? 0 : settings.capo);
}

function renderKey() {
  const info = keyInfo(key.pc, key.mode, key.sevenths);
  $('key-tonic').replaceChildren(...Array.from({ length: 12 }, (_, pc) => {
    const n = tonicName(pc, key.mode);
    return new Option(`${n} (${FRENCH[n[0]]}${n.slice(1).replace('b', '♭').replace('#', '♯')})`, pc);
  }));
  $('key-tonic').value = String(key.pc);
  $('key-mode').value = key.mode;
  $('key-sev').setAttribute('aria-pressed', String(key.sevenths));
  $('scale').textContent = currentScale().scale.join(' ');
  $('scale-kind').value = key.penta && info.hasPenta ? 'penta' : 'full';
  $('scale-kind').disabled = !info.hasPenta;
  $('key-parent').textContent = info.parent === info.tonic ? '' : `Mêmes notes que ${info.parent} majeur`;
  $('key-parent').hidden = info.parent === info.tonic;
  $('scale-toggle').setAttribute('aria-pressed', String(key.neck));
  $('scale-toggle').textContent = key.neck ? 'Cacher le manche' : 'Voir sur le manche';
  $('neck').hidden = !key.neck;
  $('neck-row').hidden = !key.neck;
  $('neck-for').value = key.bass ? 'bass' : 'guitar';
  drawNeck();
  $('key-chords').replaceChildren(...info.chords.map((c, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', String(i === key.index));
    const degree = document.createElement('small');
    degree.textContent = c.degree;
    b.append(degree, c.name);
    b.onclick = () => { key.index = i; renderKey(); $('key-chords').children[i].focus(); };
    return b;
  }));
  progression.render();
  show(info.chords[key.index].name);
}

const shapeNotes = new Map(); // first shape of each chord, per tuning and capo
function notesOf(name) {
  const id = `${tuning.id} ${settings.capo} ${name}`;
  if (!shapeNotes.has(id)) {
    const v = shapesOf(parseChord(name))[0];
    shapeNotes.set(id, v ? voicingNotes(v, openNotes()) : []);
  }
  return shapeNotes.get(id);
}

const progression = setupProgression({
  settings,
  save: saveAll,
  getKey: () => keyInfo(key.pc, key.mode, key.sevenths),
  notesOf,
  onPick(c) { key.index = c.index; renderKey(); show(c.name); },
});

const tools = setupTools({ settings, save: saveAll, getTuning: () => tuning });
const ear = setupEar();

function setTuning(t) {
  tuning = t;
  saveTuning(storage, t.id);
  $('tuning').value = t.id;
}

function setCapo(n) {
  settings.capo = n;
  saveAll();
  $('capo').value = String(n);
}

function changeKey(patch) {
  Object.assign(key, patch);
  saveKey(storage, { pc: key.pc, mode: key.mode, sevenths: key.sevenths, penta: key.penta, bass: key.bass });
  renderKey();
}

function setTab(tab) {
  const previous = state.tab;
  state.tab = tab;
  if (tab !== 'chords') $('suggest').hidden = true;
  if (tab !== 'key') progression.stop();
  if (tab !== 'tools') tools.stop();
  if (tab !== 'ear') ear.stop();
  for (const t of ['tools', 'ear']) {
    $(`tab-${t}`).setAttribute('aria-selected', String(tab === t));
    $(`view-${t}`).hidden = tab !== t;
  }
  if (tab === 'tools') tools.render();
  $('tab-key').setAttribute('aria-selected', String(tab === 'key'));
  $('key-panel').hidden = tab !== 'key';
  $('tab-chords').setAttribute('aria-selected', String(tab === 'chords'));
  $('tab-favs').setAttribute('aria-selected', String(tab === 'favs'));
  $('view-chords').hidden = tab !== 'chords' && tab !== 'key';
  $('view-favs').hidden = tab !== 'favs';
  if (tab === 'favs') renderFavs();
  if (tab === 'key') renderKey();
  // The search is shown again on return: tuning or capo may have changed meanwhile.
  if (tab === 'chords' && previous !== 'chords') show(...lastSearch);
}

$('q').addEventListener('input', () => {
  state.sel = -1;
  renderSuggest();
  setTab('chords');
  // While the text can still become a chord, keep the last result on screen.
  if (inputStatus($('q').value) === 'partial') return;
  show($('q').value);
});
$('q').addEventListener('keydown', e => {
  const items = [...$('suggest').children];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!items.length || $('suggest').hidden) return;
    e.preventDefault();
    state.sel = (state.sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === state.sel)));
  } else if (e.key === 'Enter') {
    if (state.sel >= 0 && items[state.sel]) pick(items[state.sel].textContent);
    else $('suggest').hidden = true;
  } else if (e.key === 'Escape') {
    $('suggest').hidden = true;
  }
});
$('q').addEventListener('blur', () => { $('suggest').hidden = true; });
$('q').addEventListener('focus', renderSuggest);
$('more').onclick = () => { state.shown = state.voicings.length; renderChord(); };
$('mode').onclick = () => {
  state.mode = state.mode === 'fingers' ? 'intervals' : 'fingers';
  $('mode').setAttribute('aria-pressed', String(state.mode === 'intervals'));
  $('mode').textContent = state.mode === 'intervals' ? 'Afficher les doigts' : 'Afficher les intervalles';
  drawNeck();
  renderChord();
};
$('fav-chord').onclick = () => { if (state.chord) { favs.toggle({ chord: state.chord.name, frets: null }); renderChord(); renderFavs(); } };
$('tab-chords').onclick = () => setTab('chords');
$('tab-favs').onclick = () => setTab('favs');
$('tuning').replaceChildren(...TUNINGS.map(t => new Option(t.id === 'dadgad' ? t.name : `${t.name} (${t.strings.map(s => s[0].toUpperCase() + s.slice(1)).join('')})`, t.id)));
setTuning(tuning);
$('capo').replaceChildren(...Array.from({ length: 10 }, (_, n) => new Option(n ? `Capo ${n}` : 'Sans capo', n)));
setCapo(settings.capo);
function refresh() {
  $('suggest').hidden = true;
  if (state.tab === 'key') renderKey();
  else if (state.tab === 'tools') tools.renderStrings();
  else show(...lastSearch);
}
$('tuning').onchange = e => { setTuning(tuningById(e.target.value)); refresh(); };
$('capo').onchange = e => { setCapo(Number(e.target.value)); refresh(); };
$('tab-key').onclick = () => setTab('key');
$('tab-tools').onclick = () => setTab('tools');
$('tab-ear').onclick = () => setTab('ear');
$('key-mode').replaceChildren(...MODE_LIST.map(m => new Option(m.name, m.id)));
$('key-tonic').onchange = e => changeKey({ pc: Number(e.target.value), index: 0 });
$('key-mode').onchange = e => changeKey({ mode: e.target.value, index: 0 });
$('key-sev').onclick = () => changeKey({ sevenths: !key.sevenths });
$('scale-play').onclick = () => playScale(currentScale().midis.map(m => (key.neck && key.bass ? m - 12 : m)));
$('neck-for').onchange = e => changeKey({ bass: e.target.value === 'bass' });
$('scale-kind').onchange = e => changeKey({ penta: e.target.value === 'penta' });
$('scale-toggle').onclick = () => { key.neck = !key.neck; renderKey(); };
renderFavs();

function openLink() {
  const link = parseLink(location.hash);
  if (!link) return;
  if (link.key) Object.assign(key, link.key, { index: 0 });
  setTab(link.tab);
  if (link.chord) { $('q').value = link.chord; show(link.chord); }
}
openLink();
window.addEventListener('hashchange', openLink);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
