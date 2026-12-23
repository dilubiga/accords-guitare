// Facts shown in the guide. Notes and formulas come from the app's own modules.
import { keyInfo } from './keys.js';
import { pitchClass } from './theory.js';

export const CHORD_NAMES = {
  '': ['Majeur', 'stable, lumineux'], m: ['Mineur', 'stable, plus sombre'], 5: ['Quinte (power chord)', 'ni majeur ni mineur'],
  dim: ['Diminué', 'tendu, instable'], aug: ['Augmenté', 'suspendu, étrange'],
  sus2: ['Suspendu 2', 'ouvert, aérien'], sus4: ['Suspendu 4', 'attend une résolution'],
  7: ['Septième (de dominante)', 'tire vers un autre accord ; blues'], maj7: ['Septième majeure', 'doux, rêveur'], m7: ['Mineur septième', 'mineur adouci, soul'],
  mMaj7: ['Mineur septième majeure', 'mystérieux, film noir'], m7b5: ['Demi-diminué', 'prépare la dominante en mineur'], dim7: ['Diminué septième', 'très tendu, sert de passage'],
  '7sus4': ['Septième suspendue 4', 'dominante sans la tierce'], 6: ['Sixte', 'rétro, chaleureux'], m6: ['Mineur sixte', 'mineur, couleur dorienne'],
  9: ['Neuvième', 'funk, blues riche'], m9: ['Mineur neuvième', 'velouté'], maj9: ['Majeur neuvième', 'large, doux'], add9: ['Neuvième ajoutée', 'majeur scintillant, sans septième'],
  11: ['Onzième', 'dominante flottante'], 13: ['Treizième', 'dominante jazz, brillante'], '7b9': ['Septième, 9 bémol', 'dominante vers un accord mineur'], '7#9': ['Septième, 9 dièse', 'rock psychédélique, mordant'],
};

export const INTERVALS = [
  ['b2', 'Seconde mineure', 'Les Dents de la mer'], ['2', 'Seconde majeure', 'Frère Jacques'], ['b3', 'Tierce mineure', 'Smoke on the Water'],
  ['3', 'Tierce majeure', 'When the Saints Go Marching In'], ['4', 'Quarte juste', 'La Marseillaise (« Allons enfants »)'], ['#4 / b5', 'Triton', 'Maria (West Side Story)'],
  ['5', 'Quinte juste', 'Ah ! vous dirai-je, maman'], ['b6', 'Sixte mineure', 'The Entertainer (après les deux notes d’élan)'], ['6', 'Sixte majeure', 'My Bonnie'],
  ['b7', 'Septième mineure', 'Somewhere (West Side Story)'], ['7', 'Septième majeure', 'Take On Me (refrain)'], ['8', 'Octave', 'Over the Rainbow'],
].map(([symbol, name, song], i) => ({ semis: i + 1, symbol, name, song }));

// From the brightest to the darkest. mark: the note that gives the color; vamp: chords to loop.
export const MODES_BY_COLOR = [
  { id: 'lydian', mark: '#4', mood: 'rêveur, flottant', vamp: [0, 1] },
  { id: 'major', mark: null, mood: 'clair, stable', vamp: [0, 3, 4] },
  { id: 'mixolydian', mark: 'b7', mood: 'rock, blues, folk', vamp: [0, 6, 3] },
  { id: 'dorian', mark: '6', mood: 'mineur mais lumineux, funk', vamp: [0, 3] },
  { id: 'minor', mark: 'b6', mood: 'triste, dramatique', vamp: [0, 5, 6] },
  { id: 'phrygian', mark: 'b2', mood: 'sombre, flamenco, métal', vamp: [0, 1] },
  { id: 'locrian', mark: 'b5', mood: 'instable, rarement une tonique', vamp: [0, 1] },
];

export const FIFTHS = Array.from({ length: 12 }, (_, i) => {
  const pc = (i * 7) % 12;
  const { tonic, scale, chords } = keyInfo(pc, 'major', false);
  const count = scale.filter(n => n.length > 1).length;
  const sign = scale.some(n => n[1] === '#') ? '♯' : '♭';
  return { pc, major: tonic, minor: chords[5].name, signature: count ? count + sign : '' };
});

const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const capoTable = (shapes, max) => shapes.map(s => Array.from({ length: max + 1 }, (_, n) => ROOTS[(pitchClass(s) + n) % 12]));
