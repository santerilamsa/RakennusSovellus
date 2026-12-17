import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { KIDS_CHAIR_DEPTH, kidsChairModel } from './kidsChair';

const defaults = (): ParamValues => Object.fromEntries(kidsChairModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => kidsChairModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const seatHeight of [250, 300, 350]) for (const width of [250, 300, 400]) combos.push({ seatHeight, width });

describe('kidsChairModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(kidsChairModel.id).toBe('kids-chair');
    expect(kidsChairModel.category).toBe('kids');
    expect(r.overall).toEqual({ width: 300, height: 520, depth: 285 });
    expect(KIDS_CHAIR_DEPTH).toBe(285);
    expect(part(r, 'front-leg')).toMatchObject({ profileId: '42x42', length: 278, quantity: 2 });
    expect(part(r, 'back-leg')).toMatchObject({ profileId: '42x42', length: 520, quantity: 2 });
    expect(part(r, 'seat-board')).toMatchObject({ profileId: '22x95', length: 300, quantity: 2 });
    expect(part(r, 'seat-rear')).toMatchObject({ profileId: '22x95', length: 216, quantity: 1 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'sides', 'join', 'seat', 'finish']);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = kidsChairModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall.width).toBe(values.width);
    expect(r.overall.height).toBe(values.seatHeight + 220);
    // Istuimen yläpinta on valitulla korkeudella
    for (const b of [...part(r, 'seat-board').placements, ...part(r, 'seat-rear').placements])
      expect(range(b, 'y')[1]).toBeCloseTo(values.seatHeight, 6);
    // Istuinlaudat tukeutuvat jalkoihin tai vöihin
    const supports = [...part(r, 'front-leg').placements, ...part(r, 'back-leg').placements, ...part(r, 'side-apron').placements];
    for (const b of part(r, 'seat-board').placements) expect(supports.filter((s) => faceContact(b, s)).length).toBeGreaterThanOrEqual(2);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(kidsChairModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärät vastaavat liitoksia', () => {
    const f = build().fasteners;
    expect(f.find((x) => x.fastenerId === 'screw-5x80')!.quantity).toBe(24); // 12 liitosta × 2
    expect(f.find((x) => x.fastenerId === 'screw-4.5x50')!.quantity).toBe(12); // 3 lautaa × 4
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build({ seatHeight: 320 }).steps.map((s) => s.text).join(' ');
    expect(all).toContain('298 mm');
    expect(all).toContain('540 mm');
    expect(all).toContain('285 mm');
    expect(all).toContain('myrkyttömiä');
  });
});
