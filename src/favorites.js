// Favorites kept on this device. A favorite is a whole chord (frets: null) or one shape
// in one tuning, with or without a capo. Older shapes are in standard tuning, no capo.

const KEY = 'accords:favoris';
const tuningOf = f => (f.frets ? f.tuning ?? 'standard' : null);
const capoOf = f => (f.frets ? f.capo ?? 0 : 0);
const same = (a, b) => a.chord === b.chord && (a.frets ?? null) === (b.frets ?? null) && tuningOf(a) === tuningOf(b) && capoOf(a) === capoOf(b);
const valid = f => f && typeof f.chord === 'string' && (f.frets === null || typeof f.frets === 'string');

function load(storage) {
  try {
    const raw = storage && storage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data.filter(valid) : [];
  } catch {
    return [];
  }
}

export function createFavorites(storage) {
  let items = load(storage);
  const save = () => {
    try { if (storage) storage.setItem(KEY, JSON.stringify(items)); } catch { /* keep in memory */ }
  };
  return {
    list: () => items.slice(),
    has: fav => items.some(f => same(f, fav)),
    toggle(fav) {
      const entry = { chord: fav.chord, frets: fav.frets ?? null, tuning: tuningOf(fav), ...(capoOf(fav) ? { capo: capoOf(fav) } : {}) };
      if (items.some(f => same(f, entry))) {
        items = items.filter(f => !same(f, entry));
        save();
        return false;
      }
      items = [entry, ...items];
      save();
      return true;
    },
  };
}
