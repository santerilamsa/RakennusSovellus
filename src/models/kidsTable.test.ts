import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { kidsTableModel } from './kidsTable';

const defaults = (): ParamValues => Object.fromEntries(kidsTableModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => kidsTableModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [500, 700, 1000])
  for (const width of [400, 500, 650, 700]) for (const height of [400, 480, 600]) combos.push({ length, width, height });

describe('kidsTableModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(kidsTableModel.id).toBe('kids-table');
    expect(kidsTableModel.category).toBe('kids');
    expect(r.overall).toEqual({ width: 700, height: 480, depth: 500 });
    expect(part(r, 'leg')).toMatchObject({ profileId: '42x42', length: 458, quantity: 4 });
    expect(part(r, 'long-apron')).toMatchObject({ profileId: '22x70', length: 576, quantity: 2 });
    expect(part(r, 'short-apron')).toMatchObject({ profileId: '22x70', length: 376, quantity: 2 });
    expect(part(r, 'top-board').length).toBe(700);
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'ends', 'frame', 'top', 'finish']);
  });

  it('korkeus on lasten mittakaavassa', () => {
    const h = kidsTableModel.params.find((p) => p.id === 'height')!;
    expect(h.min).toBeGreaterThanOrEqual(400);
    expect(h.max).toBeLessThanOrEqual(600);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = kidsTableModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.width });
    // Taso on ylhäällä ja täyttää leveyden raottomasti
    const top = part(r, 'top-board');
    for (const b of top.placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    expect(top.placements.reduce((s, b) => s + b.sz, 0)).toBeCloseTo(values.width, 6);
    // Jokainen jalka koskee tasoa
    for (const leg of part(r, 'leg').placements) expect(top.placements.some((b) => faceContact(leg, b))).toBe(true);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(kidsTableModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärät vastaavat liitoksia', () => {
    const r = build();
    const boards = part(r, 'top-board').quantity;
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')!.quantity).toBe(16);
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(boards * 4);
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build({ height: 520 }).steps.map((s) => s.text).join(' ');
    expect(all).toContain('498 mm');
    expect(all).toContain('576 mm');
    expect(all).toContain('376 mm');
    expect(all).toContain('myrkyttömiä');
  });
});
