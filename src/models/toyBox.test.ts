import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, intersects, part, range } from './geometry.testutil';
import { toyBoxModel } from './toyBox';

const defaults = (): ParamValues => Object.fromEntries(toyBoxModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => toyBoxModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [600, 800, 1000])
  for (const depth of [350, 400, 450, 500]) for (const height of [290, 435, 580]) combos.push({ length, depth, height });

describe('toyBoxModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(toyBoxModel.id).toBe('toy-box');
    expect(toyBoxModel.category).toBe('kids');
    expect(r.overall).toEqual({ width: 800, height: 479, depth: 400 });
    expect(part(r, 'post')).toMatchObject({ profileId: '42x42', length: 435, quantity: 4 });
    expect(part(r, 'wall-long')).toMatchObject({ profileId: '22x145', length: 800, quantity: 6 });
    expect(part(r, 'wall-end')).toMatchObject({ profileId: '22x145', length: 356, quantity: 6 });
    expect(part(r, 'lid-cleat')).toMatchObject({ profileId: '22x45', length: 266, quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'walls', 'lid', 'safety', 'finish']);
  });

  it('kansi on irrallinen: ei saranoita eikä tukivartta', () => {
    const r = build();
    expect(r.fasteners.some((f) => f.fastenerId === 'hinge-60' || f.fastenerId === 'lid-stay')).toBe(false);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = toyBoxModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height + 44, depth: values.depth });
    // Kansi on seinien päällä ja täyttää syvyyden raottomasti
    const lid = part(r, 'lid-board');
    for (const b of lid.placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height + 44, 6);
    expect(lid.placements.reduce((s, b) => s + b.sz, 0)).toBeCloseTo(values.depth, 6);
    // Sovitusrimat ovat kannen alla eivätkä osu pystyihin
    for (const c of part(r, 'lid-cleat').placements) {
      expect(lid.placements.some((b) => faceContact(c, b))).toBe(true);
      for (const p of part(r, 'post').placements) expect(intersects(c, p)).toBe(false);
    }
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(toyBoxModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärät vastaavat liitoksia', () => {
    const r = build();
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(48); // 3 kerrosta × 16
    const boards = part(r, 'floor-board').quantity + part(r, 'lid-board').quantity;
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4x40')!.quantity).toBe(boards * 4);
  });

  it('vaiheissa on turvallisuusohjeet', () => {
    const r = build();
    const safety = r.steps.find((s) => s.id === 'safety')!;
    expect(safety.text).toContain('saranoita');
    expect(safety.text).toContain('sormille');
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('myrkyttömiä');
    expect(all).toContain('356 mm');
  });
});
