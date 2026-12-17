import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { sideBoardLevels, toolboxModel } from './toolbox';

const defaults = (): ParamValues => Object.fromEntries(toolboxModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => toolboxModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [400, 550, 800])
  for (const height of [360, 400, 450, 500, 560]) combos.push({ length, height });

describe('toolboxModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(toolboxModel.id).toBe('toolbox');
    expect(toolboxModel.category).toBe('workshop');
    expect(toolboxModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 550, height: 400, depth: 195 });
    expect(part(r, 'end')).toMatchObject({ profileId: '22x195', length: 400, quantity: 2 });
    expect(part(r, 'bottom')).toMatchObject({ profileId: '22x195', length: 506, quantity: 1 });
    expect(part(r, 'side')).toMatchObject({ profileId: '22x95', length: 506, quantity: 4 }); // (400 − 170) / 95 → 2 / sivu
    expect(part(r, 'handle')).toMatchObject({ profileId: '48x48', length: 506, quantity: 1 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'mark', 'base', 'sides', 'handle', 'finish']);
  });

  it('sivulautoja on 2–4 per sivu ja käsille jää vähintään 100 mm', () => {
    expect(sideBoardLevels(360)).toBe(2);
    expect(sideBoardLevels(560)).toBe(4);
    for (let height = 360; height <= 560; height += 10) {
      const levels = sideBoardLevels(height);
      expect(levels).toBeGreaterThanOrEqual(2);
      expect(height - 48 - (22 + levels * 95)).toBeGreaterThanOrEqual(100);
      expect(height - 48 - (22 + levels * 95)).toBeLessThan(100 + 95);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = toolboxModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: 195 });

    const ends = part(r, 'end').placements;
    for (const b of ends) {
      expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
      expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    }
    // Pohja, kantopuu ja sivulaudat ovat päätylautojen välissä: jokainen koskee kumpaakin päätyä
    for (const id of ['bottom', 'handle', 'side'])
      for (const b of part(r, id).placements) expect(ends.filter((e) => faceContact(b, e)).length, id).toBe(2);
    // Kantopuun yläpinta on laatikon korkeudella ja sivulautojen yläpuolella on vähintään 100 mm aukko
    const handle = part(r, 'handle').placements[0];
    expect(range(handle, 'y')[1]).toBeCloseTo(values.height, 6);
    const sideTop = Math.max(...part(r, 'side').placements.map((b) => range(b, 'y')[1]));
    expect(range(handle, 'y')[0] - sideTop).toBeGreaterThanOrEqual(100);
    // Sivulaudat etu- ja takareunassa, pinottuina ilman rakoa pohjan päällä
    const bottom = part(r, 'bottom').placements[0];
    for (const s of part(r, 'side').placements) {
      expect(Math.abs(range(s, 'z')[0]) === 97.5 || Math.abs(range(s, 'z')[1]) === 97.5).toBe(true);
    }
    expect(part(r, 'side').placements.filter((s) => faceContact(s, bottom)).length).toBe(2);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(toolboxModel.build({ ...defaults(), ...values }), [6, 6]);
  });

  it('ruuvit eivät tule läpi', () => {
    const r = build();
    expect(50 - 22).toBeLessThan(part(r, 'bottom').placements[0].sz); // 4,5×50 päätylaudasta pohjan päähän (195 mm leveä)
    expect(50 - 22).toBeLessThan(95); // sivulaudan pää
    expect(80 - 22).toBeLessThan(part(r, 'handle').placements[0].sx); // 5×80 kantopuun päähän (58 mm)
    expect(40 - 22).toBeLessThan(95); // 4×40 pohjasta sivulaudan alareunaan
  });

  it('vaiheissa on todelliset mitat ja korostukset osuvat osiin', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('400 mm');
    expect(all).toContain('506 mm');
    expect(all).toContain('212 mm'); // sivulautojen yläreuna 22 + 2 × 95 = 212
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('mark').assemblesPartIds).toEqual([]);
    expect(step('base').highlightPartIds).toEqual(['end', 'bottom']);
    expect(step('sides').highlightPartIds).toEqual(['side']);
    expect(step('handle').highlightPartIds).toEqual(['handle']);
  });
});
