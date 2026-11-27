import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { BuildResult, ParamValues, ProjectModel } from '../core/types';
import { getI18n } from '../i18n';
import { formatters } from '../i18n/lang';
import { createStorageShelfModel } from './storageShelf';

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.
// Rekisteröinti (models/index.ts) tehdään erikseen, joten tässä testataan tehdasta suoraan.

const CASES: ParamValues[] = [
  {},
  { width: 600, height: 1000, depth: 300, levels: 6 },
  { width: 2000, height: 2400, depth: 600, levels: 6 },
  { width: 1530, height: 2010, depth: 450, levels: 2 },
];

const fiModel = createStorageShelfModel('fi');
const enModel = createStorageShelfModel('en');
const defaults = (m: ProjectModel): ParamValues => Object.fromEntries(m.params.map((p) => [p.id, p.default]));
const values = (v: ParamValues) => ({ ...defaults(fiModel), ...v });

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

describe('varastohylly molemmilla kielillä', () => {
  it('parametrit ovat samat (vain nimet eroavat)', () => {
    const strip = (m: ProjectModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({ id, unit, min, max, step, d }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.difficulty).toBe(fiModel.difficulty);
    expect(enModel.category).toBe(fiModel.category);
    expect(fiModel.name).toBe('Varastohylly');
    expect(enModel.name).toBe('Storage shelving unit');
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
    const v = values({ width: 1530, height: 1000, levels: 6 });
    const fi = fiModel.build(v);
    const en = enModel.build(v);
    expect(en.parts.map((p) => p.name)).toEqual(['Post', 'Long rail', 'End cross piece', 'Shelf slat']);
    const enText = en.steps.map((s) => s.text).join(' ');
    const fiText = fi.steps.map((s) => s.text).join(' ');
    expect(enText).toContain('1,530 mm');
    expect(fiText).toContain(formatters('fi').mm(1530)); // fi-FI: sitova välilyönti
    expect(enText).toContain('4.5×50');
    expect(fiText).toContain('4,5×50');
    expect(enText).toContain('at most 3 levels (requested 6)');
    expect(fiText).toContain('enintään 3 tasoa (pyydetty 6)');
    expect(enText).toMatch(/\d and \d/);
    expect(fiText).toMatch(/\d ja \d/);
    expect(enText).not.toMatch(/[äöÄÖ]/);
    for (const p of en.parts) expect(p.name).not.toMatch(/[äöÄÖ]/);
    for (const f of en.fasteners) expect(f.note ?? '').not.toMatch(/[äöÄÖ]/);
    for (const s of en.steps) expect(s.title).not.toMatch(/[äöÄÖ]/);
    expect(en.steps.map((s) => s.title)).toEqual([
      'Cut the parts',
      'Mark the posts',
      'Assemble the end frames',
      'Join the end frames with rails',
      'Install the shelf slats',
      'Finishing',
      'Anchor to the wall',
    ]);
  });

  it('seinäkiinnitys näkyy ostoslistalla kielen mukaan', () => {
    const r = fiModel.build(values({}));
    const en = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('en').shoppingLabels).lines.map((l) => l.label);
    const fi = buildShoppingList(optimizeCuts(r.parts), r.fasteners, getI18n('fi').shoppingLabels).lines.map((l) => l.label);
    expect(en.some((l) => l.startsWith('Wall plug 8 mm'))).toBe(true);
    expect(fi.some((l) => l.startsWith('Yleistulppa 8 mm'))).toBe(true);
    expect(en.some((l) => l.startsWith('Wood screw 6×120'))).toBe(true);
  });
});
