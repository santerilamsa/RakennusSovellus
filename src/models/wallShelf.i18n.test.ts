import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { defaultValues } from '.';
import { createWallShelfModel } from './wallShelf';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { width: 400, height: 300, levels: 5 },
  { width: 1200, height: 1200, depth: 195, levels: 5 },
  { width: 810, height: 500, depth: 140, levels: 4 },
  { depth: 150, levels: 2 },
];

const fiModel = createWallShelfModel('fi');
const enModel = createWallShelfModel('en');
const values = (v: ParamValues) => ({ ...defaultValues(fiModel), ...v });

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

describe('seinähylly molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Seinähylly');
    expect(enModel.name).toBe('Wall shelf');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    for (const v of CASES) {
      const en = enModel.build(values(v));
      const enText = en.steps.map((s) => `${s.title} ${s.text}`).join(' ');
      expect(enText).not.toMatch(/[äöÄÖ]/);
      for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
      for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    }
    const v = values({ width: 1200, height: 1200, levels: 5 });
    const fiText = fiModel.build(v).steps.map((s) => s.text).join(' ');
    const en = enModel.build(v);
    const enText = en.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,200 mm');
    expect(fiText).toContain('1 200 mm'); // fi-FI: sitova välilyönti
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(en.parts.map((p) => p.name)).toContain('Hanging rail');
    expect(en.parts.find((p) => p.id === 'divider')!.name).toBe('Center divider (ripped to 123 mm wide)');
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut and rip the parts',
      'Mark the shelf positions',
      'Assemble the shelves on the center divider',
      'Assemble the frame',
      'Fit the hanging rails',
      'Surface finish',
      'Mount on the wall',
    ]);
    expect(enModel.build(values({ height: 300, levels: 5 })).steps[0].text).toContain(
      'at most 2 shelves (requested 5)',
    );
  });
});
