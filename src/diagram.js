// Render a chord shape as an SVG string (style validated on 2026-12-20).

const ROOT = '#D85A30';
const OTHER = '#7F77DD';
const BARRE = '#AFA9EC';
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const x = i => 30 + 20 * i;
const TOP = 40;
const FRET_H = 25;

export function renderDiagram(v, mode, names = STRING_NAMES) {
  const out = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 175" width="170" height="175" class="diagram" role="img">');
  out.push('<g stroke="currentColor" stroke-opacity="0.45" stroke-width="1">');
  for (let i = 0; i < 6; i++) out.push(`<line x1="${x(i)}" y1="${TOP}" x2="${x(i)}" y2="${TOP + 4 * FRET_H}"/>`);
  for (let k = v.baseFret === 1 ? 1 : 0; k <= 4; k++) out.push(`<line x1="30" y1="${TOP + k * FRET_H}" x2="130" y2="${TOP + k * FRET_H}"/>`);
  out.push('</g>');
  if (v.baseFret === 1) out.push(`<line x1="29" y1="${TOP}" x2="131" y2="${TOP}" stroke="currentColor" stroke-width="4"/>`);
  else out.push(`<text class="basefret" x="148" y="56" font-size="12" fill="currentColor" fill-opacity="0.7">${v.baseFret}</text>`);

  v.frets.forEach((f, i) => {
    if (f === null) out.push(`<text x="${x(i)}" y="33" font-size="12" text-anchor="middle" fill="currentColor" fill-opacity="0.7">×</text>`);
    if (f === 0) out.push(`<circle class="open" cx="${x(i)}" cy="29" r="4" fill="none" stroke="currentColor" stroke-opacity="0.7" stroke-width="1.2"/>`);
  });

  const cy = f => TOP + FRET_H * (f - v.baseFret) + 12;
  if (v.barre) {
    const { fret, from, to } = v.barre;
    out.push(`<rect x="${x(from) - 10}" y="${cy(fret) - 10}" width="${x(to) - x(from) + 20}" height="20" rx="10" fill="${BARRE}" opacity="0.55"/>`);
  }

  v.frets.forEach((f, i) => {
    if (f === null || f === 0) return;
    const color = v.intervals[i] === '1' ? ROOT : OTHER;
    const label = mode === 'intervals' ? v.intervals[i] : v.fingers[i];
    out.push(`<circle cx="${x(i)}" cy="${cy(f)}" r="9" fill="${color}"/>`);
    out.push(`<text x="${x(i)}" y="${cy(f) + 4}" font-size="11" font-weight="500" text-anchor="middle" fill="#ffffff">${label}</text>`);
  });

  names.forEach((n, i) => {
    out.push(`<text x="${x(i)}" y="158" font-size="11" text-anchor="middle" fill="currentColor" fill-opacity="0.6">${n}</text>`);
  });
  out.push('</svg>');
  return out.join('');
}
