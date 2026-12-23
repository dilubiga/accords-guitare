// Classic chord progressions, one chord per bar, as positions in the key (0 = first degree).
export const PROGRESSIONS = [
  { id: 'pop', bars: [0, 4, 5, 3] },
  { id: 'doowop', bars: [0, 5, 3, 4] },
  { id: 'rock', bars: [0, 3, 4, 3] },
  { id: 'sixte', bars: [5, 3, 0, 4] },
  { id: 'jazz', bars: [1, 4, 0, 0] },
  { id: 'descente', bars: [0, 6, 5, 6] },
  { id: 'epique', bars: [0, 5, 2, 6] },
  { id: 'canon', name: 'Canon', bars: [0, 4, 5, 2, 3, 0, 3, 4] },
  { id: 'blues', name: 'Blues 12 mesures', seventh: true, bars: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4] },
];

export function progressionChords(p, info) {
  const minor = info.intervals[2] === 'b3';
  return p.bars.map(index => {
    const { degree, name } = info.chords[index];
    if (!p.seventh) return { index, degree, name };
    // A blues plays seventh chords that do not all belong to the key.
    const roman = degree.replace('°', '');
    return minor
      ? { index, degree: `${roman.toLowerCase()}7`, name: `${info.scale[index]}m7` }
      : { index, degree: `${roman.toUpperCase()}7`, name: `${info.scale[index]}7` };
  });
}

export const progressionLabel = (p, info) => p.name || progressionChords(p, info).map(c => c.degree).join(' – ');
