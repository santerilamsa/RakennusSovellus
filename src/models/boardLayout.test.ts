import { describe, expect, it } from 'vitest';
import { boardCenters, boardLayout } from './boardLayout';

describe('boardLayout', () => {
  it('täyttää mitan laudoilla ja tasaisilla raoilla', () => {
    for (let span = 500; span <= 1300; span += 10) {
      const l = boardLayout(span);
      expect(l.count).toBeGreaterThanOrEqual(2);
      expect(l.gap).toBeGreaterThanOrEqual(0);
      expect(l.count * l.width + (l.count - 1) * l.gap).toBeCloseTo(span, 6);
      expect(l.gap, `span ${span}`).toBeLessThanOrEqual(10);
    }
  });
  it('valitsee leveimmän laudan, jolla rako jää pieneksi', () => {
    expect(boardLayout(600)).toMatchObject({ width: 195, count: 3, gap: 7.5 });
    expect(boardLayout(580)).toMatchObject({ width: 145, count: 4, gap: 0 });
    expect(boardLayout(800)).toMatchObject({ width: 195, count: 4, gap: 20 / 3 });
    expect(boardLayout(700)).toMatchObject({ width: 95, count: 7 }); // leveämmille jäisi yli 8 mm:n rako
  });
  it('keskipisteet alkavat ensimmäisen laudan puolesta välistä ja päättyvät reunaan', () => {
    const l = boardLayout(610);
    const c = boardCenters(l);
    expect(c[0]).toBe(l.width / 2);
    expect(c[c.length - 1] + l.width / 2).toBeCloseTo(610, 6);
  });
});
