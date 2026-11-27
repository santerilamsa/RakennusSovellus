import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { defaultValues } from '.';
import { createOutdoorChairModel } from './outdoorChair';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { seatWidth: 500, seatHeight: 350, seatDepth: 450, backHeight: 450 },
  { seatWidth: 700, seatHeight: 450, seatDepth: 600, backHeight: 650 },
  { seatWidth: 650, seatDepth: 560 },
];

const fiModel = createOutdoorChairModel('fi');
const enModel = createOutdoorChairModel('en');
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

describe('ulkotuoli molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Ulkotuoli');
    expect(enModel.name).toBe('Outdoor chair');
    expect(enModel.params.map((p) => p.label)).toEqual(['Seat width', 'Seat height', 'Seat depth', 'Backrest height']);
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
    const v = values({ seatWidth: 700, seatHeight: 450, seatDepth: 600, backHeight: 650 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toContain('Armrest');
    expect(en.parts.map((p) => p.name)).toContain('Seat slat');
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    // korkeus 450 + 650 = 1 100 ei esiinny teksteissä; istuinkehyksen lävistäjä hypot(700, 720) ≈ 1 004
    expect(enText).toContain('1,004 mm');
    expect(fiText).toMatch(/1\s004 mm/); // fi-FI: sitova välilyönti
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).toMatch(/stainless/i);
    expect(enText).toMatch(/hot-dip galvanized/);
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut the parts',
      'Assemble the seat frame',
      'Assemble the backrest frame',
      'Attach the legs and stretchers',
      'Attach the backrest',
      'Screw on the seat slats',
      'Screw on the back boards',
      'Attach the armrests',
      'Outdoor finish',
    ]);
  });
});
