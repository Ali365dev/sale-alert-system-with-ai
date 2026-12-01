export const BANK_SORT_OPTIONS = [
  { id: 'shuffle', label: 'Shuffled' },
  { id: 'popular', label: 'Popular (most reviews)' },
  { id: 'discount', label: 'Most discount' },
  { id: 'rating', label: 'Highest rated' },
];

export const DEFAULT_BANK_SORT = 'shuffle';

// One seed per app launch: a fresh mix each time the app opens, but the list
// doesn't jump around while the user filters or pulls to refresh.
const SESSION_SEED = Math.floor(Math.random() * 2 ** 31);

/** Deterministic pseudo-random rank for a place id (a 32-bit integer hash).
 * Ranking every id independently keeps a filtered list in the same relative
 * order as the full list. */
/* eslint-disable no-bitwise -- integer hash */
export const shuffleRank = (id, seed) => {
  let h = (Number(id) ^ seed) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
};
/* eslint-enable no-bitwise */

const COMPARATORS = {
  popular: (a, b) => (b.review_count ?? 0) - (a.review_count ?? 0),
  discount: (a, b) => (b.max_discount ?? 0) - (a.max_discount ?? 0),
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
};

export const sortBusinesses = (list, mode, seed = SESSION_SEED) => {
  if (mode === 'shuffle') {
    return [...list].sort((a, b) => shuffleRank(a.id, seed) - shuffleRank(b.id, seed));
  }
  const compare = COMPARATORS[mode];
  return compare ? [...list].sort(compare) : list;
};
