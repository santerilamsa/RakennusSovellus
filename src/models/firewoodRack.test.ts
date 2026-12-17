import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { expectSoundGeometry, expectValidReferences, part, range } from './geometry.testutil';
import { endBoardCount, firewoodRackModel, floorLayout, roofBoardsPerSide } from './firewoodRack';

const defaults = (): ParamValues => Object.fromEntries(firewoodRackModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => firewoodRackModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [800, 1200, 2000])
  for (const height of [1000, 1200, 1800])
    for (const depth of [300, 400, 600]) for (const roof of [0, 1]) combos.push({ length, height, depth, roof });

describe('firewoodRackModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(firewoodRackModel.id).toBe('firewood-rack');
    expect(firewoodRackModel.category).toBe('outdoor');
    expect(r.overall).toEqual({ width: 1320, height: 1368, depth: 580 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 1200, quantity: 4 });
    expect(part(r, 'base-rail')).toMatchObject({ profileId: '48x98', length: 1104, quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'frame', 'floor', 'ends', 'roof', 'finish']);
  });

  it('katos on valinnainen', () => {
    const r = build({ roof: 0 });
    expect(r.parts.some((p) => p.id.startsWith('roof'))).toBe(false);
    expect(r.overall).toEqual({ width: 1200, height: 1200, depth: 400 });
    expect(r.steps.map((s) => s.id)).not.toContain('roof');
  });

  it('pohja on irti maasta', () => {
    for (const b of part(build(), 'base-rail').placements) expect(range(b, 'y')[0]).toBe(100);
  });

  it('apufunktiot', () => {
    expect(endBoardCount(1200)).toBe(5);
    expect(floorLayout(1104).count).toBe(10);
    expect(roofBoardsPerSide(400)).toBe(2);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    expectSoundGeometry(firewoodRackModel.build(values));
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(firewoodRackModel.build(values), [5, 6]);
  });

  it('vaiheissa mainitaan ulkokäyttö ja mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toMatch(/ruostumat/);
    expect(all).toMatch(/puunsuoja/);
    expect(all).toMatch(/vesi valuu/);
    expect(all).toContain(formatters('fi').mm(1200));
  });
});
