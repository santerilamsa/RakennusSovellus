import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { expectSoundGeometry, expectValidReferences, part, range } from './geometry.testutil';
import { birdFeederModel, trayBoards } from './birdFeeder';

const defaults = (): ParamValues => Object.fromEntries(birdFeederModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => birdFeederModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [200, 300, 400]) for (const depth of [190, 285]) for (const height of [800, 1200, 1500]) combos.push({ width, depth, height });

describe('birdFeederModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(birdFeederModel.id).toBe('bird-feeder');
    expect(birdFeederModel.category).toBe('outdoor');
    expect(r.overall).toEqual({ width: 300, height: 1448, depth: 285 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 1200, quantity: 1 });
    expect(part(r, 'tray-board')).toMatchObject({ profileId: '22x95', length: 300, quantity: 3 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'tray', 'strips', 'roof', 'finish']);
  });

  it('pohjalautojen määrä', () => {
    expect(trayBoards(190)).toBe(2);
    expect(trayBoards(285)).toBe(3);
  });

  it('reunalistat ovat pohjalevyn päällä', () => {
    const r = build();
    for (const id of ['edge-long', 'edge-short']) for (const b of part(r, id).placements) expect(range(b, 'y')[0]).toBe(1222);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    expectSoundGeometry(birdFeederModel.build(values));
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(birdFeederModel.build(values), [5, 5]);
  });

  it('vaiheissa mainitaan ulkokäyttö ja mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toMatch(/ruostumat/);
    expect(all).toMatch(/puunsuoja/);
    expect(all).toMatch(/vedenpoisto/);
    expect(all).toContain(formatters('fi').mm(300));
  });
});
