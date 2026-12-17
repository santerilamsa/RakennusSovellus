import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { entryBenchModel, maxShelves, slatLayout } from './entryBench';

const defaults = (): ParamValues => Object.fromEntries(entryBenchModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => entryBenchModel.build({ ...defaults(), ...over });
const has = (r: BuildResult, id: string) => r.parts.some((p) => p.id === id);

const combos: ParamValues[] = [];
for (const length of [700, 1000, 1400])
  for (const depth of [300, 350, 450])
    for (const height of [400, 410, 450, 500]) for (const shelves of [1, 2]) combos.push({ length, depth, height, shelves });

describe('entryBenchModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(entryBenchModel.id).toBe('entry-bench');
    expect(entryBenchModel.category).toBe('furniture');
    expect(r.overall).toEqual({ width: 1000, height: 450, depth: 350 });
    expect(part(r, 'leg')).toMatchObject({ profileId: '48x48', length: 428, quantity: 4 });
    expect(part(r, 'long-apron')).toMatchObject({ profileId: '22x70', length: 864, quantity: 2 });
    expect(part(r, 'short-apron')).toMatchObject({ profileId: '22x70', length: 214, quantity: 2 });
    expect(part(r, 'cross-bar')).toMatchObject({ length: 240, quantity: 2 });
    expect(part(r, 'shelf-long-rail')).toMatchObject({ profileId: '22x45', quantity: 2 });
    expect(part(r, 'shelf-support')).toMatchObject({ length: 217, quantity: 2 });
    expect(part(r, 'seat-board').length).toBe(1000);
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'ends', 'frame', 'shelf', 'seat', 'finish']);
  });

  it('hyllytasojen määrä rajataan korkeuden mukaan', () => {
    expect(maxShelves(400)).toBe(1);
    expect(maxShelves(410)).toBe(2);
    expect(maxShelves(500)).toBe(2);
    expect(part(build({ height: 400, shelves: 2 }), 'shelf-long-rail').quantity).toBe(2);
    expect(build({ height: 400, shelves: 2 }).steps.map((s) => s.text).join(' ')).toContain('rajattiin');
    expect(part(build({ height: 450, shelves: 2 }), 'shelf-long-rail').quantity).toBe(4);
  });

  it('latat täyttävät hyllyn tasaisella raolla', () => {
    for (const span of [164, 200, 214, 314]) {
      const { count, gap } = slatLayout(span);
      expect(count * 70 + (count - 1) * gap).toBeCloseTo(span, 6);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(70);
    }
  });

  it('poikkirimoja ja hyllytukia on jokaisella pituudella', () => {
    for (const length of [700, 1000, 1400]) {
      const r = build({ length, shelves: 2 });
      expect(has(r, 'cross-bar')).toBe(true);
      expect(part(r, 'shelf-support').quantity).toBe(2 * part(r, 'cross-bar').quantity);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = entryBenchModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.depth });
    // Istuin on ylhäällä, täyttää syvyyden raottomasti ja jokainen lauta on ruuvattavissa vyöhön
    const seat = part(r, 'seat-board');
    for (const b of seat.placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    expect(seat.placements.reduce((s, b) => s + b.sz, 0)).toBeCloseTo(values.depth, 6);
    const aprons = [...part(r, 'long-apron').placements, ...part(r, 'short-apron').placements];
    for (const b of seat.placements) expect(aprons.some((a) => faceContact(a, b))).toBe(true);
    // Poikkirimojen väli on enintään 450 mm
    const barXs = has(r, 'cross-bar') ? part(r, 'cross-bar').placements.map((b) => b.x) : [];
    const legX = part(r, 'leg').placements[0].x;
    const pts = [-legX, ...barXs.sort((a, b) => a - b), legX];
    for (let i = 1; i < pts.length; i++) expect(pts[i] - pts[i - 1]).toBeLessThanOrEqual(450 + 1e-6);
    // Hyllylatat ovat rimojen päällä ja kenkien päälle jää vähintään 100 mm
    const slats = part(r, 'shelf-slat').placements;
    const rails = part(r, 'shelf-short-rail').placements;
    for (const s of slats) expect(rails.some((rl) => faceContact(rl, s))).toBe(true);
    const slatTops = [...new Set(slats.map((s) => range(s, 'y')[1]))].sort((a, b) => a - b);
    const apronBottom = Math.min(...aprons.map((a) => range(a, 'y')[0]));
    const railBottoms = [...new Set(part(r, 'shelf-long-rail').placements.map((b) => range(b, 'y')[0]))].sort((a, b) => a - b);
    expect(slatTops.length).toBe(part(r, 'shelf-long-rail').quantity / 2);
    expect(apronBottom - slatTops[slatTops.length - 1]).toBeGreaterThanOrEqual(100);
    if (slatTops.length === 2) expect(railBottoms[1] - slatTops[0]).toBeGreaterThanOrEqual(100);
    expect(railBottoms[0]).toBeGreaterThan(0);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(entryBenchModel.build({ ...defaults(), ...values }), [6, 6]);
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain('428 mm');
    expect(all).toContain('864 mm');
    expect(all).toContain('214 mm');
    expect(all).toContain('240 mm');
  });
});
