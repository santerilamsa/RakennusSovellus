import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues } from '../core/types';
import { getI18n } from '../i18n';
import { defaultValues } from '.';
import { createPicnicTableModel } from './picnicTable';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { length: 1200, tableWidth: 600, tableHeight: 700, benchHeight: 400 },
  { length: 2400, tableWidth: 900, tableHeight: 780, benchHeight: 460 },
  { tableWidth: 640 },
];

const fiModel = createPicnicTableModel('fi');
const enModel = createPicnicTableModel('en');
const values = (v: ParamValues) => ({ ...defaultValues(fiModel), ...v });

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

describe('piknikpöytä molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: typeof fiModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe('picnic-table');
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Piknikpöytä');
    expect(enModel.name).toBe('Picnic table');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    const v = values({ tableWidth: 640 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,800 mm');
    expect(fiText).toContain('1 800 mm');
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).toMatch(/galvanized or stainless/);
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const s of en.steps) expect(s.title).not.toMatch(/[äöÄÖ]/);
    expect(en.parts.find((p) => p.id === 'top-edge')!.name).toBe('Top board, edge (ripped to 67 mm wide)');
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut the parts',
      'Assemble the table frames',
      'Attach the bench legs',
      'Stand the frames and fit the stretcher',
      'Fasten the top boards',
      'Fasten the seat boards',
      'Sand and finish',
      'Place and check',
    ]);
  });
});
