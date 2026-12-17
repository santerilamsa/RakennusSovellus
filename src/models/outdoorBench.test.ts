import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, part } from './geometry.testutil';
import { formatters } from '../i18n/lang';
import { outdoorBenchModel, seatGap } from './outdoorBench';

const defaults = (): ParamValues => Object.fromEntries(outdoorBenchModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => outdoorBenchModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [1000, 1400, 1800])
  for (const seatHeight of [400, 450, 480])
    for (const depth of [410, 440, 470]) for (const backrest of [0, 1]) combos.push({ length, seatHeight, depth, backrest });

describe('outdoorBenchModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(outdoorBenchModel.id).toBe('outdoor-bench');
    expect(outdoorBenchModel.category).toBe('outdoor');
    expect(r.overall).toEqual({ width: 1400, height: 780, depth: 564 });
    expect(part(r, 'seat-slat')).toMatchObject({ profileId: '48x98', length: 1400, quantity: 4 });
    expect(part(r, 'bearer')).toMatchObject({ profileId: '48x98', length: 536, quantity: 2 });
    expect(part(r, 'rear-leg')).toMatchObject({ length: 780, quantity: 2 });
    expect(part(r, 'front-leg')).toMatchObject({ length: 450, quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'frames', 'rails', 'seat', 'back', 'finish']);
  });

  it('selkänoja on valinnainen', () => {
    const r = build({ backrest: 0 });
    expect(r.parts.some((p) => p.id === 'back-slat')).toBe(false);
    expect(r.overall.height).toBe(450);
    expect(r.steps.map((s) => s.id)).not.toContain('back');
  });

  it('istuinlautojen väli on 6–26 mm', () => {
    expect(seatGap(410)).toBeCloseTo(6, 6);
    expect(seatGap(470)).toBeCloseTo(26, 6);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = outdoorBenchModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall.width).toBe(values.length);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(outdoorBenchModel.build(values), [5, 6]);
  });

  it('vaiheissa mainitaan ulkokäyttö ja mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toMatch(/ruostumat/);
    expect(all).toMatch(/puunsuoja/);
    expect(all).toMatch(/vesi valuu/);
    expect(all).toContain(formatters('fi').mm(1400));
  });
});
