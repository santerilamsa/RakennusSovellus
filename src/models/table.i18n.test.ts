import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { defaultValues, localizeModel, MODELS, modelsFor } from '.';
import { createTableModel } from './table';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { length: 1800, height: 720 },
  { length: 2400, width: 1000, height: 1000, overhang: 60, shelf: 1 },
  { length: 800, width: 500, height: 600, overhang: 0, shelf: 1 },
  { width: 520, overhang: 60 },
  { width: 610, overhang: 35, shelf: 1 },
];

const fiModel = createTableModel('fi');
const enModel = createTableModel('en');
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
  return { total: list.total, lines: list.lines.map(({ kind, itemId, quantity, unitPrice, total }) => ({ kind, itemId, quantity, unitPrice, total })) };
};

describe('pöytä molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) => m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(enModel.name).toBe('Wooden table');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
    // Sahaussuunnitelma on sama osa-id:iden ja pituuksien osalta.
    const cuts = (r: BuildResult) =>
      optimizeCuts(r.parts).boards.map((b) => ({ ...b, cuts: b.cuts.map(({ partId, length }) => ({ partId, length })) }));
    expect(cuts(en)).toEqual(cuts(fi));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    const v = values({ length: 1800, height: 720 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toContain('Long apron');
    expect(en.parts.map((p) => p.name)).toContain('Leg');
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,800 mm');
    expect(enText).toContain('1,740 mm');
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('1 800 mm');
    expect(fiText).toContain('4,5×50');
    // Ei suomenkielisiä sanoja englanninkielisessä ohjeessa.
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut the parts to length',
      'Assemble the frame',
      'Attach the legs',
      'Install the top',
      'Finish',
    ]);
  });

  it('ostoslistan nimet ja hinnat kielen mukaan', () => {
    const r = fiModel.build(values({}));
    const list = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('en').shoppingLabels);
    const labels = list.lines.map((l) => l.label);
    expect(labels.some((l) => /^48×98 × \d\.\d m$/.test(l))).toBe(true);
    expect(labels).toContain('Wood screw 6×120 (pack of 80)');
    expect(labels).toContain('Wood glue D3 (750 ml)');
    expect(getI18n('en').fmt.eur(101.78)).toBe('€101.78');
    expect(getI18n('fi').fmt.eur(101.78)).toBe('101,78 €');
  });

  it('localizeModel ja modelsFor vaihtavat vain kielen', () => {
    expect(MODELS).toBe(modelsFor('fi'));
    expect(localizeModel(MODELS[0], 'en')).toBe(modelsFor('en')[0]);
    expect(localizeModel(modelsFor('en')[0], 'fi')).toBe(MODELS[0]);
  });
});
