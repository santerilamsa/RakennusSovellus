import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues, ProjectModel } from '../core/types';
import { getI18n } from '../i18n';
import { formatters } from '../i18n/lang';
import { createBirdFeederModel } from './birdFeeder';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [{}, { width: 200, depth: 190, height: 800 }, { width: 400, depth: 285, height: 1500 }];

const fiModel = createBirdFeederModel('fi');
const enModel = createBirdFeederModel('en');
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

describe('lintulauta molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: ProjectModel) => m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Lintulauta');
    expect(enModel.name).toBe('Bird feeder');
  });

  it.each(CASES)('osat, mitat ja ostoslistan luvut ovat identtiset: %o', (v) => {
    const fi = fiModel.build(values(v));
    const en = enModel.build(values(v));
    expect(numbers(en)).toEqual(numbers(fi));
    expect(shopping(en, 'en')).toEqual(shopping(fi, 'fi'));
  });

  it('tekstit ovat käännetty ja luvut muotoiltu kielen mukaan', () => {
    const v = values({ width: 400 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toEqual(['Post', 'Tray board', 'Long edge strip', 'Short edge strip', 'Roof post', 'Roof lower board', 'Roof middle board', 'Ridge board']);
    const enText = en.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('400 mm');
    expect(fi.steps.map((s) => s.text).join(' ')).toContain(formatters('fi').mm(400));
    expect(enText).toContain('4.5×50');
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const s of en.steps) expect(s.title).not.toMatch(/[äöÄÖ]/);
    expect(enModel.description).not.toMatch(/[äöÄÖ]/);
  });
});
