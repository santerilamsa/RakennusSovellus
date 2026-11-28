import { describe, expect, it } from 'vitest';
import { pruneCache, retryDelay } from './thumbnails';

describe('pruneCache', () => {
  const filled = (n: number) => new Map(Array.from({ length: n }, (_, i) => [`k${i}`, `url${i}`]));

  it('poistaa vanhimmat kuvat rajan yli', () => {
    const cache = filled(5);
    pruneCache(cache, () => false, 3);
    expect([...cache.keys()]).toEqual(['k2', 'k3', 'k4']);
  });

  it('ei poista käytössä olevia kuvia', () => {
    const cache = filled(5);
    pruneCache(cache, (k) => k === 'k0' || k === 'k1', 3);
    expect([...cache.keys()]).toEqual(['k0', 'k1', 'k4']);
  });

  it('ei tee mitään rajan alla', () => {
    const cache = filled(2);
    pruneCache(cache, () => false, 3);
    expect(cache.size).toBe(2);
  });
});

describe('retryDelay', () => {
  it('kasvaa eksponentiaalisesti ja rajautuu 30 sekuntiin', () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(retryDelay)).toEqual([2000, 4000, 8000, 16000, 30000, 30000, 30000]);
  });
});
