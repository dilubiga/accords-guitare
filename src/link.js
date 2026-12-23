// Addresses that open the app on an example, e.g. #accord=D/F%23 or
// #onglet=tonalite&note=D&mode=dorian&gamme=penta&manche=guitare
import { parseChord, pitchClass } from './theory.js';
import { MODE_LIST } from './keys.js';

const TABS = { accords: 'chords', tonalite: 'key', favoris: 'favs', outils: 'tools', oreille: 'ear' };

export function parseLink(hash) {
  const q = new URLSearchParams((hash || '').replace(/^#/, ''));
  const chord = q.get('accord');
  if (chord !== null) return parseChord(chord) ? { tab: 'chords', chord } : null;
  const tab = Object.hasOwn(TABS, q.get('onglet')) ? TABS[q.get('onglet')] : null;
  if (!tab) return null;
  if (tab !== 'key' || !q.has('note')) return { tab };
  const note = q.get('note');
  const mode = q.get('mode') || 'major';
  if (!/^[A-G][#b]?$/.test(note) || !MODE_LIST.some(m => m.id === mode)) return null;
  return { tab, key: { pc: pitchClass(note), mode, penta: q.get('gamme') === 'penta', neck: q.has('manche'), bass: q.get('manche') === 'basse' } };
}
