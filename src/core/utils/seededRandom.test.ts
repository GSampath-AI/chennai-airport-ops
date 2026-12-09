import { describe, expect, it } from 'vitest';
import { createSeededRandom, pick, randInt } from './seededRandom';

describe('createSeededRandom', () => {
  it('is deterministic for the same seed', () => {
    const a = createSeededRandom(42);
    const b = createSeededRandom(42);
    const seqA = [a(), a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it('differs for different seeds', () => {
    const a = createSeededRandom(1);
    const b = createSeededRandom(2);
    expect(a()).not.toEqual(b());
  });
});

describe('pick / randInt', () => {
  it('picks within bounds', () => {
    const rand = createSeededRandom(7);
    const items = ['a', 'b', 'c'] as const;
    for (let i = 0; i < 20; i++) {
      expect(items).toContain(pick(rand, items));
      const n = randInt(rand, 2, 5);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
});
