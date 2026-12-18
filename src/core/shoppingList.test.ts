import { describe, expect, it } from 'vitest';
import { buildShoppingList, formatMeters } from './shoppingList';
import type { CutPlan, StockBoard } from './types';

function board(profileId: string, stockLength: number): StockBoard {
  return { profileId, stockLength, cuts: [{ partId: 'x', partName: 'X', length: 100 }], waste: stockLength - 100 };
}

const empty: CutPlan = { boards: [], unplaceable: [] };

describe('formatMeters', () => {
  it('muotoilee suomalaisella desimaalipilkulla', () => {
    expect(formatMeters(3600)).toBe('3,6 m');
    expect(formatMeters(3000)).toBe('3,0 m');
    expect(formatMeters(6000)).toBe('6,0 m');
  });
});

describe('buildShoppingList', () => {
  it('tyhjä syöte → tyhjä lista', () => {
    expect(buildShoppingList(empty, [])).toEqual({ lines: [], total: 0, lumberTotal: 0, fastenerTotal: 0 });
  });

  it('ryhmittelee sahatavaran profiilin ja pituuden mukaan', () => {
    const plan: CutPlan = {
      boards: [board('48x98', 3600), board('48x98', 3600), board('48x98', 4200), board('22x95', 3600)],
      unplaceable: [],
    };
    const list = buildShoppingList(plan, []);
    expect(list.lines).toEqual([
      { kind: 'lumber', itemId: '48x98@3600', label: '48×98 × 3,6 m', quantity: 2, unitPrice: 10.44, total: 20.88 },
      { kind: 'lumber', itemId: '48x98@4200', label: '48×98 × 4,2 m', quantity: 1, unitPrice: 12.18, total: 12.18 },
      { kind: 'lumber', itemId: '22x95@3600', label: '22×95 × 3,6 m', quantity: 1, unitPrice: 10.44, total: 10.44 },
    ]);
    expect(list.total).toBe(43.5);
  });

  it('pyöristää kiinnikkeet ylöspäin kokonaisiin pakkauksiin', () => {
    const list = buildShoppingList(empty, [{ fastenerId: 'screw-5x80', quantity: 101 }]);
    expect(list.lines).toEqual([
      {
        kind: 'fastener',
        itemId: 'screw-5x80',
        label: 'Puuruuvi 5×80 (100 kpl)',
        quantity: 2,
        unitPrice: 8.49,
        total: 16.98,
      },
    ]);
    expect(list.total).toBe(16.98);
  });

  it('tasan pakkauskoko → yksi pakkaus', () => {
    const list = buildShoppingList(empty, [{ fastenerId: 'screw-5x80', quantity: 100 }]);
    expect(list.lines[0].quantity).toBe(1);
  });

  it('summaa saman kiinnikkeen käytöt ennen pyöristystä', () => {
    const list = buildShoppingList(empty, [
      { fastenerId: 'screw-4x40', quantity: 120, note: 'kansi' },
      { fastenerId: 'screw-5x80', quantity: 16 },
      { fastenerId: 'screw-4x40', quantity: 90, note: 'hyllyt' },
    ]);
    expect(list.lines.map((l) => [l.itemId, l.quantity])).toEqual([
      ['screw-4x40', 2], // 210 kpl → 2 × 200
      ['screw-5x80', 1],
    ]);
  });

  it('ohittaa nollamäärät; pakkauskoko 1 ilman kpl-merkintää', () => {
    const list = buildShoppingList(empty, [
      { fastenerId: 'screw-4x40', quantity: 0 },
      { fastenerId: 'glue-wood', quantity: 1 },
    ]);
    expect(list.lines).toHaveLength(1);
    expect(list.lines[0].label).toBe('Puuliima D3 (750 ml)');
    expect(list.lines[0].quantity).toBe(1);
  });

  it('pyöristää kokonaissumman senteille', () => {
    const plan: CutPlan = { boards: [board('48x98', 3300), board('22x120', 3900)], unplaceable: [] };
    // 2,9 × 3,3 = 9,57; 3,85 × 3,9 = 15,02
    const list = buildShoppingList(plan, [{ fastenerId: 'screw-4.5x50', quantity: 1 }]);
    expect(list.total).toBe(36.49);
    expect(Math.round(list.total * 100)).toBe(list.total * 100);
  });

  it('lumber-rivit ennen kiinnikkeitä', () => {
    const list = buildShoppingList({ boards: [board('42x42', 3000)], unplaceable: [] }, [
      { fastenerId: 'glue-wood', quantity: 1 },
    ]);
    expect(list.lines.map((l) => l.kind)).toEqual(['lumber', 'fastener']);
  });

  it('alasummat: lumberTotal + fastenerTotal === total', () => {
    const plan: CutPlan = { boards: [board('48x98', 3600), board('22x95', 4200)], unplaceable: [] };
    const list = buildShoppingList(plan, [
      { fastenerId: 'screw-5x80', quantity: 130 },
      { fastenerId: 'glue-wood', quantity: 1 },
    ]);
    const sum = (kind: string) =>
      Math.round(list.lines.filter((l) => l.kind === kind).reduce((s, l) => s + l.total, 0) * 100) / 100;
    expect(list.lumberTotal).toBe(sum('lumber'));
    expect(list.fastenerTotal).toBe(sum('fastener'));
    expect(list.lumberTotal).toBeGreaterThan(0);
    expect(list.fastenerTotal).toBeGreaterThan(0);
    expect(Math.round((list.lumberTotal + list.fastenerTotal) * 100)).toBe(Math.round(list.total * 100));
  });
});
