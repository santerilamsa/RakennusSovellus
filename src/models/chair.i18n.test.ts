import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { createChairModel } from './chair';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { seatHeight: 400, seatWidth: 380, seatDepth: 380, backHeight: 300 },
  { seatHeight: 480, seatWidth: 500, seatDepth: 460, backHeight: 450 },
  { seatDepth: 437, backHeight: 340 },
];

const fiModel = createChairModel('fi');
const enModel = createChairModel('en');
const values = (v: ParamValues): ParamValues => ({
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

describe('perustuoli molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Perustuoli');
    expect(enModel.name).toBe('Basic chair');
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
    const v = values({ seatHeight: 480, seatWidth: 500, seatDepth: 460, backHeight: 450 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toContain('Back leg');
    expect(en.parts.map((p) => p.name)).toContain('Rear seat board (ripped to 118 mm wide)');
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('930 mm');
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const s of en.steps) expect(s.title).not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut the parts',
      'Mark the legs',
      'Assemble the side frames',
      'Join the side frames',
      'Attach the backrest',
      'Install the seat boards',
      'Finishing',
    ]);
    expect(en.steps.map((s) => s.title)).not.toEqual(fi.steps.map((s) => s.title));
  });
});
