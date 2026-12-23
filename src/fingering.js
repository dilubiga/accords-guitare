// Finger and barre assignment for a chord shape.
// frets: 6 entries, index 0 = low E; null = muted, 0 = open.

const byFretThenString = frets => (a, b) => frets[a] - frets[b] || a - b;

export function assignFingers(frets) {
  const pressed = [];
  frets.forEach((f, i) => { if (f !== null && f > 0) pressed.push(i); });
  const fingers = frets.map(() => null);
  if (pressed.length === 0) return { fingers, barre: null };

  const minFret = Math.min(...pressed.map(i => frets[i]));
  const atMin = pressed.filter(i => frets[i] === minFret);
  const from = atMin[0];
  const to = atMin[atMin.length - 1];
  const wantsBarre = pressed.length > 4;
  let canBarre = atMin.length >= 2;
  for (let i = from; i <= to; i++) if (frets[i] === null || frets[i] === 0) canBarre = false;

  if (wantsBarre && canBarre) {
    const others = pressed.filter(i => !(frets[i] === minFret && i >= from && i <= to)).sort(byFretThenString(frets));
    if (others.length > 3) return null;
    for (const i of atMin) fingers[i] = 1;
    others.forEach((i, k) => { fingers[i] = k + 2; });
    return { fingers, barre: { fret: minFret, from, to } };
  }

  if (pressed.length > 4) return null;
  pressed.sort(byFretThenString(frets)).forEach((i, k) => { fingers[i] = k + 1; });
  return { fingers, barre: null };
}
