import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { footLength, sawhorseModel } from './sawhorse';

const defaults = (): ParamValues => Object.fromEntries(sawhorseModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => sawhorseModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const height of [500, 650, 800])
  for (const width of [600, 800, 1200])
    for (const count of [1, 2]) combos.push({ height, width, count });

describe('sawhorseModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(sawhorseModel.id).toBe('sawhorse');
    expect(sawhorseModel.category).toBe('workshop');
    expect(sawhorseModel.difficulty).toBe(1);
    expect(part(r, 'beam')).toMatchObject({ profileId: '48x98', length: 800, quantity: 2 });
    expect(part(r, 'leg')).toMatchObject({ profileId: '48x98', length: 650, quantity: 8 });
    expect(part(r, 'foot')).toMatchObject({ profileId: '48x98', length: 520, quantity: 4 });
    expect(part(r, 'brace')).toMatchObject({ profileId: '22x95', length: 800, quantity: 4 });
    expect(r.overall).toEqual({ width: 800, height: 650, depth: 2 * 520 + 200 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'mark', 'legs', 'feet', 'braces', 'finish']);
  });

  it('jalkapalkin pituus seuraa korkeutta mutta pysyy rajoissa', () => {
    expect(footLength(500)).toBe(400);
    expect(footLength(650)).toBe(520);
    expect(footLength(800)).toBe(640);
    for (let h = 500; h <= 800; h += 10) {
      expect(footLength(h)).toBeGreaterThanOrEqual(400);
      expect(footLength(h)).toBeLessThanOrEqual(640);
    }
  });

  it('yksittäinen pukki: osat ja kiinnikkeet puolittuvat', () => {
    const one = build({ count: 1 });
    const two = build();
    for (const p of one.parts) expect(two.parts.find((x) => x.id === p.id)!.quantity).toBe(p.quantity * 2);
    for (const f of one.fasteners) expect(two.fasteners.find((x) => x.fastenerId === f.fastenerId)!.quantity).toBe(f.quantity * 2);
    expect(one.overall.depth).toBe(520);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = sawhorseModel.build(values);
    // Pari on kaksi erillistä pukkia: yhtenäisyys tarkistetaan yksittäiselle
    expectSoundGeometry(r, { connected: values.count === 1 });
    expect(r.overall.width).toBe(values.width);
    expect(r.overall.height).toBe(values.height);

    const beams = part(r, 'beam').placements;
    for (const b of beams) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    // Jokaisella jalalla on tarkalleen yksi rimpi ja yksi jalkapalkki, ja jokainen tukilauta koskee kahta jalkaa
    const legs = part(r, 'leg').placements;
    for (const l of legs) {
      expect(beams.filter((b) => faceContact(l, b)).length).toBe(1);
      expect(part(r, 'foot').placements.filter((f) => faceContact(l, f)).length).toBe(1);
      expect(range(l, 'y')[0]).toBeCloseTo(0, 6);
    }
    for (const b of part(r, 'brace').placements) expect(legs.filter((l) => faceContact(b, l)).length).toBe(2);
    // Vakaus: kanta (jalkapalkin pituus) on vähintään 0,6 × korkeus
    expect(footLength(values.height)).toBeGreaterThanOrEqual(0.6 * values.height);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(sawhorseModel.build({ ...defaults(), ...values }), [6, 6]);
  });

  it('ruuvit eivät tule läpi', () => {
    const r = build();
    const leg = part(r, 'leg').placements[0];
    expect(80 - 48).toBeLessThan(part(r, 'beam').placements[0].sz); // jalka → rimpi
    expect(80 - 48).toBeLessThan(leg.sx); // jalkapalkki → jalka (98)
    expect(50 - 22).toBeLessThan(leg.sz); // tukilauta → jalka
  });

  it('vaiheissa on todelliset mitat ja korostukset osuvat osiin', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('800 mm');
    expect(all).toContain('650 mm');
    expect(all).toContain('520 mm');
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('mark').assemblesPartIds).toEqual([]);
    expect(step('feet').assemblesPartIds).toEqual(['foot']);
    expect(step('braces').assemblesPartIds).toEqual(['brace']);
  });
});
