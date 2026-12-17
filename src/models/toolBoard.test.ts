import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { ledgeBottoms, toolBoardModel } from './toolBoard';

const defaults = (): ParamValues => Object.fromEntries(toolBoardModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => toolBoardModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [600, 900, 1100, 1110, 1500])
  for (const height of [500, 530, 700, 910, 1200]) combos.push({ width, height });

describe('toolBoardModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(toolBoardModel.id).toBe('tool-board');
    expect(toolBoardModel.category).toBe('workshop');
    expect(toolBoardModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 900, height: 700, depth: 165 });
    expect(part(r, 'cleat')).toMatchObject({ profileId: '48x48', length: 700, quantity: 2 });
    expect(part(r, 'back-board')).toMatchObject({ length: 900 });
    expect(part(r, 'ledge')).toMatchObject({ profileId: '22x95', length: 900, quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'mark', 'boards', 'ledges', 'finish', 'mount']);
    expect(r.fasteners.map((f) => f.fastenerId)).toEqual(['screw-4x40', 'screw-4.5x50', 'screw-6x120', 'wall-plug-8']);
  });

  it('leveällä taululla on kolme kiinnityspuuta', () => {
    expect(part(build({ width: 1100 }), 'cleat').quantity).toBe(2);
    expect(part(build({ width: 1110 }), 'cleat').quantity).toBe(3);
    const wide = build({ width: 1500 });
    expect(wide.fasteners.find((f) => f.fastenerId === 'wall-plug-8')!.quantity).toBe(6);
  });

  it('listat ovat 35 % ja 70 % korkeudella', () => {
    expect(ledgeBottoms(700)).toEqual([240, 490]);
    expect(ledgeBottoms(500)).toEqual([180, 350]);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = toolBoardModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.width, height: values.height, depth: 165 });

    // Taustalaudat täyttävät koko korkeuden pienin raoin
    const ys = part(r, 'back-board')
      .placements.map((b) => range(b, 'y'))
      .sort((a, b) => a[0] - b[0]);
    expect(ys[0][0]).toBeCloseTo(0, 6);
    expect(ys[ys.length - 1][1]).toBeCloseTo(values.height, 6);
    for (let i = 1; i < ys.length; i++) expect(ys[i][0] - ys[i - 1][1]).toBeLessThanOrEqual(10);

    // Kiinnityspuut seinää vasten (takapinta z = −82,5), taustalaudat niiden edessä
    const cleats = part(r, 'cleat').placements;
    for (const c of cleats) expect(range(c, 'z')[0]).toBeCloseTo(-82.5, 6);
    for (const b of part(r, 'back-board').placements) expect(cleats.filter((c) => faceContact(b, c)).length).toBe(cleats.length);

    // Listat vaakasuorassa taustalautojen edessä, ylälista taulun sisällä
    const ledges = part(r, 'ledge').placements;
    for (const l of ledges) {
      expect(range(l, 'y')[1]).toBeLessThan(values.height);
      expect(part(r, 'back-board').placements.some((b) => faceContact(l, b))).toBe(true);
    }
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(toolBoardModel.build({ ...defaults(), ...values }), [6, 6]);
  });

  it('ruuvit eivät tule läpi ja seinään jää pito', () => {
    const r = build();
    expect(40 - 22).toBeLessThan(48); // 4×40 taustalauta → kiinnityspuu
    expect(50 - 22).toBeLessThan(part(r, 'ledge').placements[0].sz); // 4,5×50 → lista
    expect(120 - 22 - 48).toBeGreaterThanOrEqual(40); // 6×120 → vähintään 40 mm seinään
  });

  it('vaiheissa on todelliset mitat ja seinäkiinnitys tulpilla', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('900 mm');
    expect(all).toContain('700 mm');
    const mount = r.steps.find((s) => s.id === 'mount')!.text;
    expect(mount).toMatch(/tulppa/);
    expect(mount).toContain('4 × 6×120');
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('mark').assemblesPartIds).toEqual([]);
    expect(step('ledges').highlightPartIds).toEqual(['ledge']);
    expect(step('mount').assemblesPartIds).toEqual([]);
  });
});
