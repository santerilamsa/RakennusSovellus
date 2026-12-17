import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { midPostCount, sandboxModel } from './sandbox';

const defaults = (): ParamValues => Object.fromEntries(sandboxModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => sandboxModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [1200, 1500, 1900, 2400])
  for (const width of [1000, 1500, 2000]) for (const height of [290, 435]) combos.push({ length, width, height });

describe('sandboxModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(sandboxModel.id).toBe('sandbox');
    expect(sandboxModel.category).toBe('kids');
    expect(r.overall).toEqual({ width: 1500, height: 312, depth: 1500 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 290, quantity: 12 });
    expect(part(r, 'wall-long')).toMatchObject({ profileId: '22x145', length: 1500, quantity: 4 });
    expect(part(r, 'wall-end')).toMatchObject({ profileId: '22x145', length: 1456, quantity: 4 });
    expect(part(r, 'seat-long')).toMatchObject({ length: 1500, quantity: 2 });
    expect(part(r, 'seat-end')).toMatchObject({ length: 1210, quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'walls', 'seat', 'place', 'finish']);
  });

  it('välipystyjä tulee enintään 700 mm:n välein', () => {
    expect(midPostCount(700)).toBe(0);
    expect(midPostCount(701)).toBe(1);
    expect(midPostCount(1408)).toBe(2);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = sandboxModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height + 22, depth: values.width });
    // Istuinlaudat ovat reunan päällä ja jokaisen pystyn päällä on istuinlauta
    const seats = [...part(r, 'seat-long').placements, ...part(r, 'seat-end').placements];
    for (const b of seats) expect(range(b, 'y')[1]).toBeCloseTo(values.height + 22, 6);
    for (const p of part(r, 'post').placements) expect(seats.some((s) => faceContact(p, s)), 'pysty tukee lautaa').toBe(true);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(sandboxModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärä vastaa liitoksia', () => {
    // Oletus: 2 kerrosta, 12 pystyä (4 + 2 välipystyä pitkillä sivuilla ja päädyissä); seinät 2 × 2 × 4 × 2 × 2 = 64, istuin 12 × 2
    expect(build().fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(64 + 24);
  });

  it('vaiheissa on todelliset mitat ja turvallisuusohjeet', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain('1 456 mm'.replace(' ', ' '));
    expect(all).toContain('myrkyttömiä');
    expect(all).toContain('Pyöristä');
  });
});
