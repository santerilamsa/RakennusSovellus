import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { crossRailCount, workbenchModel } from './workbench';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';

const fiMm = formatters('fi').mm;

const defaults = (): ParamValues => Object.fromEntries(workbenchModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => workbenchModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [1000, 1230, 1600, 2000, 2400])
  for (const depth of [500, 530, 600, 790, 800])
    for (const height of [750, 900, 1000]) combos.push({ length, depth, height });

describe('workbenchModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(workbenchModel.id).toBe('workbench');
    expect(workbenchModel.category).toBe('workshop');
    expect(workbenchModel.difficulty).toBe(2);
    expect(r.overall).toEqual({ width: 1600, height: 900, depth: 600 });
    expect(part(r, 'leg')).toMatchObject({ profileId: '48x98', length: 878, quantity: 4 });
    expect(part(r, 'rail')).toMatchObject({ profileId: '48x98', length: 1600, quantity: 4 });
    expect(part(r, 'end-rail')).toMatchObject({ profileId: '48x98', length: 504, quantity: 4 });
    expect(part(r, 'cross-rail')).toMatchObject({ length: 504, quantity: 2 }); // (1600 − 96) / 700 → 2 poikittaista
    // Syvyys 600: 3 × 195 ja 7,5 mm:n raot
    expect(part(r, 'top-board')).toMatchObject({ profileId: '22x195', length: 1600, quantity: 3 });
    expect(part(r, 'shelf-board')).toMatchObject({ profileId: '22x95', length: 600 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'mark', 'ends', 'rails', 'shelf', 'top', 'finish']);
  });

  it('poikittaisjohteiden määrä kasvaa pituuden mukana', () => {
    expect(crossRailCount(1000)).toBe(1);
    expect(crossRailCount(1600)).toBe(2);
    expect(crossRailCount(2400)).toBe(3);
    for (const length of [1000, 1600, 2400]) {
      const r = build({ length });
      expect(part(r, 'cross-rail').quantity).toBe(crossRailCount(length));
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = workbenchModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.depth });

    // Tason yläpinta on penkin korkeudella ja laudat peittävät koko syvyyden pienin raoin
    const top = part(r, 'top-board').placements;
    for (const b of top) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    const zs = top.map((b) => range(b, 'z')).sort((a, b) => a[0] - b[0]);
    expect(zs[0][0]).toBeCloseTo(-values.depth / 2, 6);
    expect(zs[zs.length - 1][1]).toBeCloseTo(values.depth / 2, 6);
    for (let i = 1; i < zs.length; i++) expect(zs[i][0] - zs[i - 1][1]).toBeLessThanOrEqual(10);

    // Jalat lattiasta tason alle; jokainen johde on kiinni kahdessa jalassa
    const legs = part(r, 'leg').placements;
    for (const b of legs) {
      expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
      expect(range(b, 'y')[1]).toBeCloseTo(values.height - 22, 6);
    }
    for (const id of ['rail', 'end-rail'])
      for (const b of part(r, id).placements) expect(legs.filter((l) => faceContact(b, l)).length, id).toBe(2);
    // Jokainen tasolauta lepää päätyorttien ja poikittaisjohteiden päällä, hyllylauta kahdella johteella
    const upperSupports = [...part(r, 'rail').placements, ...part(r, 'end-rail').placements, ...part(r, 'cross-rail').placements].filter(
      (b) => Math.abs(range(b, 'y')[1] - (values.height - 22)) < 1e-6,
    );
    for (const b of top) expect(upperSupports.filter((s) => faceContact(b, s)).length).toBeGreaterThanOrEqual(2 + crossRailCount(values.length));
    const rails = part(r, 'rail').placements;
    for (const s of part(r, 'shelf-board').placements)
      expect(rails.filter((b) => faceContact(s, b) && Math.abs(range(b, 'y')[1] - range(s, 'y')[0]) < 1e-6).length).toBe(2);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), length: 1000, depth: 500, height: 750 }, { ...defaults(), length: 2400, depth: 800, height: 1000 }])
      expectValidReferences(workbenchModel.build(values), [7, 7]);
  });

  it('ruuvit eivät tule läpi', () => {
    const r = build();
    // 5×80 johteen (48) läpi jalkaan: jalka on 98 mm leveä ja 48 mm paksu päätyortin suunnassa
    expect(80 - 48).toBeLessThan(part(r, 'leg').placements[0].sz);
    expect(80 - 48).toBeLessThan(part(r, 'leg').placements[0].sx);
    // 4,5×50 tasolaudan (22) läpi johteen yläsyrjään (48)
    expect(50 - 22).toBeLessThan(part(r, 'rail').placements[0].sz);
    // 4×40 hyllylaudan (22) läpi johteen yläsyrjään
    expect(40 - 22).toBeLessThan(part(r, 'rail').placements[0].sz);
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(878)); // jalat
    expect(all).toContain(fiMm(1600)); // johteet ja tasolaudat
    expect(all).toContain('504 mm'); // päätyortit
    expect(all).toContain('3 tasolautaa');
    expect(all).toContain('298 mm'); // alemman johteen yläreuna
  });

  it('korostukset ja kokoaminen osuvat oikeisiin osiin', () => {
    const r = build();
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('mark').assemblesPartIds).toEqual([]);
    expect(step('ends').highlightPartIds).toEqual(['leg', 'end-rail']);
    expect(step('rails').assemblesPartIds).toEqual(['rail', 'cross-rail']);
    expect(step('shelf').highlightPartIds).toEqual(['shelf-board']);
    expect(step('top').highlightPartIds).toEqual(['top-board']);
  });
});
