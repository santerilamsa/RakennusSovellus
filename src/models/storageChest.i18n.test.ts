import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { createStorageChestModel } from './storageChest';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { length: 600, width: 350, height: 350 },
  { length: 1200, width: 600, height: 600 },
  { length: 1000, width: 500, height: 500 },
  { height: 382 },
];

const fiModel = createStorageChestModel('fi');
const enModel = createStorageChestModel('en');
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

describe('säilytysarkku molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Säilytysarkku');
    expect(enModel.name).toBe('Storage chest');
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
    const v = values({ length: 1000, width: 500, height: 500 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toContain('Corner post');
    expect(en.parts.map((p) => p.name)).toContain('Lid batten');
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,000 mm');
    expect(fiText).toMatch(/1\u00a0000 mm/); // fi-FI: sitova välilyönti
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).toMatch(/lid stay is essential if children/);
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const p of enModel.params) expect(`${p.label} ${p.help ?? ''}`).not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut and rip the parts',
      'Assemble the ends',
      'Fit the front and back walls',
      'Install the bottom',
      'Assemble the lid',
      'Hinges and lid stay',
      'Surface finish',
    ]);
    // Halkaisuleveys muotoillaan kielen mukaan nimessä
    expect(en.parts.find((p) => p.id === 'long-wall-rip')!.name).toBe('Front/back wall top board (ripped to 118 mm wide)');
    expect(fi.parts.find((p) => p.id === 'long-wall-rip')!.name).toBe(
      'Etu-/takaseinän ylälauta (halkaistu 118 mm leveäksi)',
    );
  });

  it('saranat ja tukivarsi näkyvät ostoslistalla kielen mukaan', () => {
    const r = fiModel.build(values({}));
    const labels = (lang: 'fi' | 'en') =>
      buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n(lang).shoppingLabels).lines;
    const hinge = labels('fi').find((l) => l.itemId === 'hinge-60')!;
    expect(hinge.quantity).toBe(1); // 2 saranaa = 1 pakkaus
    // Pakkauskoko vain kerran nimessä.
    expect(hinge.label).toBe('Sarana 60 mm (2 kpl)');
    expect(labels('en').find((l) => l.itemId === 'hinge-60')!.label).toBe('Butt hinge 60 mm (pack of 2)');
    expect(labels('fi').some((l) => l.label.startsWith('Kannen tukivarsi'))).toBe(true);
    expect(labels('en').some((l) => l.label.startsWith('Lid stay'))).toBe(true);
    expect(labels('en').some((l) => l.label.startsWith('Butt hinge 60 mm'))).toBe(true);
  });
});
