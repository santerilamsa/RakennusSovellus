import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { createCoffeeTableModel } from './coffeeTable';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { length: 1200, height: 450, width: 600 },
  { length: 1400, width: 800, height: 500, shelf: 1 },
  { length: 700, width: 400, height: 350, shelf: 0 },
  { width: 620, shelf: 0 },
];

const fiModel = createCoffeeTableModel('fi');
const enModel = createCoffeeTableModel('en');
const values = (v: ParamValues) => ({
  ...Object.fromEntries(fiModel.params.map((p) => [p.id, p.default])),
  ...v,
});

/** Rakenteen luvut ilman tekstejä. */
const numbers = (r: BuildResult) => ({
  parts: r.parts.map(({ id, profileId, length, quantity, placements }) => ({ id, profileId, length, quantity, placements })),
  fasteners: r.fasteners.map(({ fastenerId, quantity }) => ({ fastenerId, quantity })),
  toolIds: r.toolIds,
  steps: r.steps.map(({ id, highlightPartIds, toolIds }) => ({ id, highlightPartIds, toolIds })),
  overall: r.overall,
});

const shopping = (r: BuildResult, lang: 'fi' | 'en') => {
  const list = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n(lang).shoppingLabels);
  return {
    total: list.total,
    lines: list.lines.map(({ kind, itemId, quantity, unitPrice, total }) => ({ kind, itemId, quantity, unitPrice, total })),
  };
};

describe('sohvapöytä molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Sohvapöytä');
    expect(enModel.name).toBe('Coffee table');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
    const cuts = (r: BuildResult) =>
      optimizeCuts(r.parts).boards.map((b) => ({ ...b, cuts: b.cuts.map(({ partId, length }) => ({ partId, length })) }));
    expect(cuts(en)).toEqual(cuts(fi));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    for (const v of CASES) {
      const fi = fiModel.build(values(v));
      const en = enModel.build(values(v));
      const enText = en.steps.map((s) => s.title + ' ' + s.text).join(' ');
      // Ei suomenkielisiä sanoja englanninkielisessä ohjeessa.
      expect(enText).not.toMatch(/[äöÄÖ]/);
      for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
      for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
      expect(en.steps.map((s) => s.title)).not.toEqual(fi.steps.map((s) => s.title));
    }
    const v = values({ length: 1200, height: 450, width: 600 });
    const enText = enModel.build(v).steps.map((s) => s.text).join(' ');
    const fiText = fiModel.build(v).steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,200 mm');
    expect(enText).toContain('1,160 mm');
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('1 200 mm');
    expect(fiText).toContain('4,5×50');
    expect(enModel.build(values({})).steps.map((s) => s.title)).toEqual([
      'Cut the parts to length',
      'Assemble the frame',
      'Attach the legs',
      'Build the lower shelf',
      'Install the top',
      'Finish',
    ]);
    expect(enModel.build(values({})).parts.map((p) => p.name)).toContain('Shelf slat');
  });

  it('ostoslistan nimet kielen mukaan', () => {
    const r = fiModel.build(values({}));
    const labels = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('en').shoppingLabels).lines.map(
      (l) => l.label,
    );
    expect(labels.some((l) => /^22×95 × \d\.\d m$/.test(l))).toBe(true);
    expect(labels.some((l) => /^42×42 × \d\.\d m$/.test(l))).toBe(true);
    expect(labels).toContain('Wood glue D3 (750 ml)');
  });
});
