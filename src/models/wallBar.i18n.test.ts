import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { defaultValues, localizeModel, modelById, modelsFor } from '.';
import { createWallBarModel } from './wallBar';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { width: 400, glasses: 6 },
  { width: 900, height: 1000, depth: 195, glasses: 6 },
  { width: 650, height: 500, depth: 120, glasses: 0 },
  { depth: 150, glasses: 1 },
];

const fiModel = createWallBarModel('fi');
const enModel = createWallBarModel('en');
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

describe('seinäbaari molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Seinäbaari');
    expect(enModel.name).toBe('Wall bar shelf');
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
    const v = values({ width: 900, height: 1000, glasses: 6 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toContain('Front lip');
    expect(en.parts.map((p) => p.name)).toContain('Glass rack slat');
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,000 mm');
    expect(fiText).toContain('1 000 mm'); // fi-FI: sitova välilyönti
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).toContain('There are 6 slots');
    expect(fiText).toContain('Rakoja on 6');
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut and rip the parts',
      'Mark the side boards',
      'Assemble the upper part',
      'Install the bottle shelf',
      'Build the glass rack',
      'Surface finish',
      'Mount on the wall',
    ]);
    // Halkaisuleveys muotoillaan kielen mukaan nimessä
    expect(enModel.build(values({ depth: 150 })).parts.find((p) => p.id === 'side')!.name).toBe(
      'Side board (ripped to 150 mm wide)',
    );
  });

  it('uudet kiinnikkeet ja työkalut näkyvät ostoslistalla kielen mukaan', () => {
    const r = fiModel.build(values({}));
    const en = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('en').shoppingLabels).lines.map((l) => l.label);
    const fi = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('fi').shoppingLabels).lines.map((l) => l.label);
    expect(en.some((l) => l.startsWith('Wall plug 8 mm'))).toBe(true);
    expect(fi.some((l) => l.startsWith('Yleistulppa 8 mm'))).toBe(true);
    expect(getI18n('en').m.toolNames.torch).toBe('Gas torch');
  });

  it('rekisterissä molemmilla kielillä', () => {
    expect(modelById('wall-bar')?.name).toBe('Seinäbaari');
    expect(modelById('wall-bar', 'en')?.name).toBe('Wall bar shelf');
    expect(localizeModel(modelById('wall-bar')!, 'en')).toBe(modelsFor('en').find((m) => m.id === 'wall-bar'));
  });
});
