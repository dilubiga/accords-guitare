// Tuner: find the pitch of a string from microphone samples (normalized autocorrelation).
const LOWEST = 33; // Hz, below the low D of a bass
const HIGHEST = 700;
const QUIET = 0.004;
const CLEAR = 0.85;

export function detectPitch(input, rate) {
  // Remove any constant offset: it would look like a perfect match at every lag.
  const mean = input.reduce((a, b) => a + b, 0) / input.length;
  const samples = input.map(x => x - mean);
  const maxLag = Math.ceil(rate / LOWEST);
  const minLag = Math.floor(rate / HIGHEST);
  const width = samples.length - maxLag - 1;
  let energy = 0;
  for (let i = 0; i < width; i++) energy += samples[i] * samples[i];
  if (Math.sqrt(energy / width) < QUIET) return null;

  const score = new Float32Array(maxLag + 2);
  let shifted = energy;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    shifted += samples[width + lag - 1] ** 2 - samples[lag - 1] ** 2;
    let sum = 0;
    for (let i = 0; i < width; i++) sum += samples[i] * samples[i + lag];
    score[lag] = (2 * sum) / (energy + shifted);
  }
  // Skip the slope that starts at lag 0, then take the first peak nearly as high as the best:
  // later ones are the same note counted twice.
  let from = 1;
  while (from < maxLag && score[from] > 0) from++;
  from = Math.max(from, minLag);
  let best = 0;
  for (let lag = from; lag <= maxLag; lag++) best = Math.max(best, score[lag]);
  if (best < CLEAR) return null;
  for (let lag = from; lag <= maxLag; lag++) {
    const [a, b, c] = [score[lag - 1], score[lag], score[lag + 1]];
    if (b < best * 0.95 || b < a || b < c) continue;
    const bend = a - 2 * b + c;
    return rate / (lag + (bend ? (0.5 * (a - c)) / bend : 0));
  }
  return null;
}

export function closestString(freq, midi) {
  const note = 69 + 12 * Math.log2(freq / 440);
  let index = 0;
  midi.forEach((m, i) => { if (Math.abs(note - m) < Math.abs(note - midi[index])) index = i; });
  return { index, cents: Math.round((note - midi[index]) * 1e4) / 100 };
}

export const IN_TUNE = 5;
export function verdict(cents) {
  if (Math.abs(cents) <= IN_TUNE) return 'Juste !';
  return cents < 0 ? 'Trop bas : tends la corde' : 'Trop haut : détends la corde';
}
