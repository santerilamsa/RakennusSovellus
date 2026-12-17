import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { nightstandModel, shelfTopFor } from './nightstand';

const defaults = (): ParamValues => Object.fromEntries(nightstandModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => nightstandModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [350, 420, 550])
  for (const depth of [300, 350, 450]) for (const height of [450, 550, 700]) combos.push({ width, depth, height });

describe('nightstandModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(nightstandModel.id).toBe('nightstand');
    expect(nightstandModel.category).toBe('furniture');
    expect(r.overall).toEqual({ width: 420, height: 550, depth: 350 });
    expect(part(r, 'leg')).toMatchObject({ profileId: '48x48', length: 528, quantity: 4 });
    expect(part(r, 'long-apron')).toMatchObject({ profileId: '22x70', length: 294, quantity: 2 });
    expect(part(r, 'short-apron')).toMatchObject({ profileId: '22x70', length: 224, quantity: 2 });
    expect(part(r, 'low-long-rail')).toMatchObject({ profileId: '22x45', length: 294, quantity: 2 });
    expect(part(r, 'low-short-rail')).toMatchObject({ profileId: '22x45', length: 224, quantity: 2 });
    expect(part(r, 'top-board').length).toBe(420);
    expect(part(r, 'shelf-board').length).toBe(387);
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'ends', 'frame', 'shelf', 'top', 'finish']);
  });

  it('hylly on kolmanneksella korkeudesta', () => {
    expect(shelfTopFor(450)).toBe(150);
    expect(shelfTopFor(550)).toBe(180);
    expect(shelfTopFor(700)).toBe(230);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = nightstandModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.width, height: values.height, depth: values.depth });
    // Kansi on ylhäällä ja täyttää syvyyden raottomasti
    const top = part(r, 'top-board');
    for (const b of top.placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    expect(top.placements.reduce((s, b) => s + b.sz, 0)).toBeCloseTo(values.depth, 6);
    // Jokainen kansilauta on ruuvattavissa vyöhön ja jokainen jalka koskee kanteen
    const aprons = [...part(r, 'long-apron').placements, ...part(r, 'short-apron').placements];
    for (const b of top.placements) expect(aprons.some((a) => faceContact(a, b))).toBe(true);
    for (const leg of part(r, 'leg').placements) expect(top.placements.some((b) => faceContact(leg, b))).toBe(true);
    // Hyllylaudat tukeutuvat lyhyisiin rimoihin ja hylly on vöiden alla
    const rails = part(r, 'low-short-rail').placements;
    const shelf = part(r, 'shelf-board');
    for (const b of shelf.placements) expect(rails.some((rl) => faceContact(rl, b))).toBe(true);
    for (const b of shelf.placements) expect(range(b, 'y')[1]).toBeCloseTo(shelfTopFor(values.height), 6);
    const apronBottom = Math.min(...aprons.map((a) => range(a, 'y')[0]));
    expect(apronBottom - shelfTopFor(values.height)).toBeGreaterThanOrEqual(150);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(nightstandModel.build({ ...defaults(), ...values }), [6, 6]);
  });

  it('ruuvimäärät vastaavat liitoksia', () => {
    const r = build();
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')!.quantity).toBe(24);
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(part(r, 'top-board').quantity * 4);
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4x40')!.quantity).toBe(part(r, 'shelf-board').quantity * 4);
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain('528 mm');
    expect(all).toContain('294 mm');
    expect(all).toContain('224 mm');
    expect(all).toContain('387 mm');
    expect(all).toContain('180 mm');
  });
});
