import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues, ProjectModel } from '../core/types';
import { getI18n } from '../i18n';
import { createEntryBenchModel } from './entryBench';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [{}, { length: 700, depth: 300, height: 400, shelves: 1 }, { length: 1400, depth: 450, height: 500, shelves: 2 }, { length: 1150, depth: 380, height: 430, shelves: 2 }];

const fiModel = createEntryBenchModel('fi');
const enModel = createEntryBenchModel('en');
const defaults = (m: ProjectModel): ParamValues => Object.fromEntries(m.params.map((p) => [p.id, p.default]));
const values = (v: ParamValues) => ({ ...defaults(fiModel), ...v });

const numbers = (r: BuildResult) => ({
  parts: r.parts.map(({ id, profileId, length, quantity, placements }) => ({ id, profileId, length, quantity, placements })),
  fasteners: r.fasteners.map(({ fastenerId, quantity }) => ({ fastenerId, quantity })),
  toolIds: r.toolIds,
  steps: r.steps.map(({ id, highlightPartIds, assemblesPartIds, toolIds }) => ({ id, highlightPartIds, assemblesPartIds, toolIds })),
  overall: r.overall,
});

const shopping = (r: BuildResult, lang: 'fi' | 'en') => {
  const list = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n(lang).shoppingLabels);
  return {
    total: list.total,
    lines: list.lines.map(({ kind, itemId, quantity, unitPrice, total }) => ({ kind, itemId, quantity, unitPrice, total })),
  };
};

describe('eteispenkki molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: ProjectModel) => m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Eteispenkki kenkätilalla');
    expect(enModel.name).toBe('Entryway bench with shoe storage');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    const v = values({ length: 1400 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toEqual(['Leg', 'Long apron', 'Short apron', 'Cross bar', 'Long shelf rail', 'Short shelf rail', 'Shelf support', 'Shelf slat', 'Seat board']);
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toMatch(/\d,\d{3} mm/);
    expect(fiText).toMatch(/\d\s\d{3} mm/);
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const s of en.steps) expect(s.title).not.toMatch(/[äöÄÖ]/);
    expect(enModel.description).not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual(['Cut the parts', 'Assemble the ends', 'Join the ends with the long parts', 'Fit the shoe shelf', 'Fit the seat', 'Sand and finish']);
    expect(fiText).toContain('eteisessä');
    expect(enText).toContain('hallway');
  });
});
