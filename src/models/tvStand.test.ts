import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { dividerLimits, tvStandModel } from './tvStand';

const defaults = (): ParamValues => Object.fromEntries(tvStandModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => tvStandModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [800, 1000, 1400, 2000])
  for (const depth of [300, 400, 500])
    for (const height of [350, 450, 600]) for (const dividers of [1, 2, 4]) combos.push({ length, depth, height, dividers });

/** Aukkojen vapaat leveydet: päätysivujen ja välisienien sisäpintojen väliset etäisyydet. */
const bays = (r: BuildResult): number[] => {
  const panels = [...part(r, 'side-board').placements, ...part(r, 'divider-board').placements];
  const xs = [...new Set(panels.map((b) => Math.round(b.x * 1000) / 1000))].sort((a, b) => a - b);
  return xs.slice(1).map((x, i) => x - xs[i] - 22);
};

describe('tvStandModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(tvStandModel.id).toBe('tv-stand');
    expect(tvStandModel.category).toBe('furniture');
    expect(r.overall).toEqual({ width: 1400, height: 450, depth: 400 });
    expect(part(r, 'back-rail')).toMatchObject({ profileId: '22x70', length: 1356, quantity: 2 });
    expect(part(r, 'top-board').length).toBe(1400);
    expect(part(r, 'bottom-board').length).toBe(1400);
    expect(part(r, 'side-board').length).toBe(400);
    expect(part(r, 'divider-board').length).toBe(378);
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'panels', 'carcass', 'top', 'finish']);
    // 2 väliseinää → 3 samanlevyistä aukkoa
    const widths = bays(r);
    expect(widths).toHaveLength(3);
    for (const w of widths) expect(w).toBeCloseTo((1356 - 44) / 3, 2);
  });

  it('väliseinien määrä rajataan aukkojen leveyden mukaan', () => {
    expect(dividerLimits(800)).toEqual({ min: 1, max: 1 });
    expect(dividerLimits(1400)).toEqual({ min: 2, max: 4 });
    expect(dividerLimits(2000).min).toBe(3);
    // Liian vähän: leveä aukko nostetaan, liian paljon: kapea aukko rajataan
    expect(bays(build({ length: 2000, dividers: 1 })).length).toBe(4);
    expect(bays(build({ length: 800, dividers: 4 })).length).toBe(2);
    expect(build({ length: 800, dividers: 4 }).steps.map((s) => s.text).join(' ')).toContain('rajattu');
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = tvStandModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.depth });
    // Pohja lattiassa, kansi ylhäällä ja molemmat täyttävät syvyyden raottomasti
    for (const id of ['bottom-board', 'top-board']) {
      expect(part(r, id).placements.reduce((s, b) => s + b.sz, 0)).toBeCloseTo(values.depth, 6);
    }
    for (const b of part(r, 'top-board').placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    for (const b of part(r, 'bottom-board').placements) expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
    // Paneelit täyttävät pohjan ja kannen välin, ja kaikki aukot ovat sallitun levyisiä
    for (const id of ['side-board', 'divider-board']) {
      const byX = new Map<number, number>();
      for (const b of part(r, id).placements) byX.set(b.x, (byX.get(b.x) ?? 0) + b.sy);
      for (const total of byX.values()) expect(total).toBeCloseTo(values.height - 44, 6);
    }
    for (const w of bays(r)) {
      expect(w).toBeGreaterThanOrEqual(250 - 1e-6);
      expect(w).toBeLessThanOrEqual(600 + 1e-6);
    }
    // Takarimat koskevat sivuja ja kantta tai pohjaa
    const sides = part(r, 'side-board').placements;
    const base = [...part(r, 'top-board').placements, ...part(r, 'bottom-board').placements];
    for (const rail of part(r, 'back-rail').placements) {
      expect(sides.some((s) => faceContact(rail, s))).toBe(true);
      expect(base.some((b) => faceContact(rail, b))).toBe(true);
    }
  });

  it('paneelit ovat pohjan ja kannen välissä', () => {
    const r = build({ height: 500 });
    for (const id of ['side-board', 'divider-board']) {
      const ys = part(r, id).placements.flatMap((b) => range(b, 'y'));
      expect(Math.min(...ys)).toBeCloseTo(22, 6);
      expect(Math.max(...ys)).toBeCloseTo(478, 6);
    }
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(tvStandModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toMatch(/1\s400 mm/);
    expect(all).toMatch(/1\s356 mm/);
    expect(all).toContain('378 mm');
    expect(all).toContain('406 mm');
  });
});
