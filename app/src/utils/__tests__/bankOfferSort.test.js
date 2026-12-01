import { shuffleRank, sortBusinesses } from '../bankOfferSort';

const places = [
  { id: 1, name: 'A', review_count: 900, max_discount: 10, rating: 4.1 },
  { id: 2, name: 'B', review_count: 5, max_discount: 15, rating: 4.9 },
  { id: 3, name: 'C', review_count: 120, max_discount: 40, rating: 3.8 },
];

const names = (list) => list.map((b) => b.name);
const many = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, name: `P${i + 1}` }));

test('shuffle mixes the places instead of keeping the API order', () => {
  const ids = sortBusinesses(many, 'shuffle', 12345).map((b) => b.id);
  expect(ids).not.toEqual(many.map((b) => b.id));
  expect([...ids].sort((a, b) => a - b)).toEqual(many.map((b) => b.id));
});

test('shuffle is stable for one seed and keeps relative order when filtered', () => {
  const full = sortBusinesses(many, 'shuffle', 777).map((b) => b.id);
  expect(sortBusinesses(many, 'shuffle', 777).map((b) => b.id)).toEqual(full);
  const evens = sortBusinesses(many.filter((b) => b.id % 2 === 0), 'shuffle', 777).map((b) => b.id);
  expect(evens).toEqual(full.filter((id) => id % 2 === 0));
});

test('a different seed gives a different order', () => {
  const first = sortBusinesses(many, 'shuffle', 1).map((p) => p.id);
  const second = sortBusinesses(many, 'shuffle', 2).map((p) => p.id);
  expect(first).not.toEqual(second);
  expect(shuffleRank(5, 1)).not.toBe(shuffleRank(5, 2));
});

test('popular sorts by review count', () => {
  expect(names(sortBusinesses(places, 'popular'))).toEqual(['A', 'C', 'B']);
});

test('discount and rating keep their existing order', () => {
  expect(names(sortBusinesses(places, 'discount'))).toEqual(['C', 'B', 'A']);
  expect(names(sortBusinesses(places, 'rating'))).toEqual(['B', 'A', 'C']);
});

test('does not mutate the input list', () => {
  const copy = [...many];
  sortBusinesses(many, 'shuffle', 9);
  expect(many).toEqual(copy);
});
