import { describe, expect, it } from 'vitest';
import { optimizeCuts } from './cutOptimizer';
import { SAW_KERF, STOCK_LENGTHS } from './materials';
import type { CutPlan, Part } from './types';

function part(id: string, length: number, quantity: number, profileId = '48x98'): Part {
  const placements = Array.from({ length: quantity }, () => ({ x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 }));
  return { id, name: id.toUpperCase(), profileId, length, quantity, placements };
}

function checkInvariants(parts: Part[], plan: CutPlan) {
  for (const b of plan.boards) {
    expect(STOCK_LENGTHS).toContain(b.stockLength);
    expect(b.cuts.length).toBeGreaterThan(0);
    const sum = b.cuts.reduce((s, c) => s + c.length, 0);
    expect(sum + SAW_KERF * (b.cuts.length - 1)).toBeLessThanOrEqual(b.stockLength);
    expect(b.waste).toBe(b.stockLength - sum);
    expect(b.waste).toBeGreaterThanOrEqual(0);
    // Lauta on lyhennetty pienimpään riittävään myyntipituuteen
    const smaller = STOCK_LENGTHS.filter((l) => l < b.stockLength);
    for (const l of smaller) expect(sum + SAW_KERF * (b.cuts.length - 1)).toBeGreaterThan(l);
    // Laudalla vain oman profiilin kappaleita
    for (const c of b.cuts) {
      expect(parts.find((p) => p.id === c.partId)?.profileId).toBe(b.profileId);
    }
  }
  // Jokainen kappale on täsmälleen kerran joko laudalla tai unplaceable-listassa
  const counts = new Map<string, number>();
  for (const c of [...plan.boards.flatMap((b) => b.cuts), ...plan.unplaceable]) {
    counts.set(c.partId, (counts.get(c.partId) ?? 0) + 1);
  }
  for (const p of parts) {
    const expected = p.length > 0 ? p.quantity : 0;
    expect(counts.get(p.id) ?? 0).toBe(expected);
  }
}

const totalLength = (plan: CutPlan) => plan.boards.reduce((s, b) => s + b.stockLength, 0);

describe('optimizeCuts', () => {
  it('tyhjä syöte → tyhjä suunnitelma', () => {
    expect(optimizeCuts([])).toEqual({ boards: [], unplaceable: [] });
  });

  it('ohittaa osat, joiden määrä on 0', () => {
    expect(optimizeCuts([part('a', 1000, 0)])).toEqual({ boards: [], unplaceable: [] });
  });

  it('yksi lyhyt kappale → lyhin myyntipituus', () => {
    const plan = optimizeCuts([part('a', 500, 1)]);
    expect(plan.boards).toHaveLength(1);
    expect(plan.boards[0].stockLength).toBe(3000);
    expect(plan.boards[0].waste).toBe(2500);
    expect(plan.boards[0].cuts).toEqual([{ partId: 'a', partName: 'A', length: 500 }]);
  });

  it('kappale tasan myyntipituus mahtuu ilman hukkaa', () => {
    const plan = optimizeCuts([part('a', 3600, 1)]);
    expect(plan.boards[0].stockLength).toBe(3600);
    expect(plan.boards[0].waste).toBe(0);
    expect(plan.unplaceable).toEqual([]);
  });

  it('pisin myyntipituus (6000) kelpaa, 6001 ei', () => {
    const plan = optimizeCuts([part('a', 6000, 1), part('b', 6001, 2)]);
    expect(plan.boards).toHaveLength(1);
    expect(plan.boards[0].stockLength).toBe(6000);
    expect(plan.unplaceable).toEqual([
      { partId: 'b', partName: 'B', length: 6001 },
      { partId: 'b', partName: 'B', length: 6001 },
    ]);
  });

  it('kaksi kappaletta täyttää laudan tasan kerfin kanssa', () => {
    // 1498 + 3 + 1499 = 3000
    const plan = optimizeCuts([part('a', 1498, 1), part('b', 1499, 1)]);
    expect(plan.boards).toHaveLength(1);
    expect(plan.boards[0].stockLength).toBe(3000);
    expect(plan.boards[0].waste).toBe(3);
  });

  it('yksi millimetri liikaa kerfin takia → pidempi lauta', () => {
    // 1499 + 3 + 1499 = 3001 > 3000
    const plan = optimizeCuts([part('a', 1499, 2)]);
    expect(plan.boards).toHaveLength(1);
    expect(plan.boards[0].stockLength).toBe(3300);
  });

  it('kerf otetaan huomioon jokaisessa sahauksessa', () => {
    // 4 × 1000 + 3 × 3 = 4009 → ei mahdu 3900:aan, mahtuu 4200:aan
    const plan = optimizeCuts([part('a', 1000, 4)]);
    expect(plan.boards).toHaveLength(1);
    expect(plan.boards[0].stockLength).toBe(4200);
    expect(plan.boards[0].waste).toBe(200);
  });

  it('ryhmittelee profiileittain', () => {
    const parts = [part('a', 1000, 2, '48x98'), part('b', 1000, 2, '22x95'), part('c', 800, 1, '48x98')];
    const plan = optimizeCuts(parts);
    checkInvariants(parts, plan);
    expect(new Set(plan.boards.map((b) => b.profileId))).toEqual(new Set(['48x98', '22x95']));
    // profiilit esiintymisjärjestyksessä
    expect(plan.boards[0].profileId).toBe('48x98');
  });

  it('valitsee halvemman jaon kuin pelkkä 6 m FFD', () => {
    // 4 × 2900: 6 m laudoilla 2 × 6000 = 12 000 mm (2900+3+2900 = 5803 → lyhennys 6000),
    // 3 m laudoilla 4 × 3000 = 12 000 mm; kumpikin 12 m mutta 6 m → 2 lautaa.
    const plan = optimizeCuts([part('a', 2900, 4)]);
    expect(totalLength(plan)).toBe(12000);
    expect(plan.boards).toHaveLength(2);

    // 3 × 1900: 6 m kapasiteetilla 1900×3+6 = 5706 → 6000; parempi ei ole olemassa.
    const plan2 = optimizeCuts([part('b', 1900, 3)]);
    expect(totalLength(plan2)).toBe(6000);
  });

  it('pienentää kokonaismetrejä, kun yhtenäinen pienempi kapasiteetti on parempi', () => {
    // 6 × 2000: 6 m kapasiteetilla 2 kpl/lauta (2000+3+2000+3+2000 = 6006 > 6000)
    // → 3 × 4200 = 12 600 mm. 4200-kapasiteetti antaa saman; tulos ei saa olla huonompi.
    const parts = [part('a', 2000, 6)];
    const plan = optimizeCuts(parts);
    checkInvariants(parts, plan);
    expect(totalLength(plan)).toBeLessThanOrEqual(12600);
  });

  it('on deterministinen', () => {
    const parts = [
      part('leg', 720, 4, '48x48'),
      part('apron', 1200, 2),
      part('apron2', 600, 2),
      part('top', 1400, 7, '22x120'),
    ];
    const a = optimizeCuts(parts);
    const b = optimizeCuts(parts);
    expect(a).toEqual(b);
    checkInvariants(parts, a);
  });

  it('säilyttää invariantit satunnaisella syötteellä', () => {
    let seed = 42;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    for (let round = 0; round < 30; round++) {
      const parts: Part[] = Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) =>
        part(`p${i}`, 100 + Math.floor(rnd() * 6500), 1 + Math.floor(rnd() * 6), rnd() < 0.5 ? '48x98' : '22x95'),
      );
      const plan = optimizeCuts(parts);
      checkInvariants(parts, plan);
      // Ei koskaan huonompi kuin yksi lauta per kappale
      const naive = parts
        .filter((p) => p.length <= 6000)
        .reduce((s, p) => s + p.quantity * STOCK_LENGTHS.find((l) => l >= p.length)!, 0);
      expect(totalLength(plan)).toBeLessThanOrEqual(naive);
    }
  });
});
