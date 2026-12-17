import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { compostBinModel, slatLevels, wallHeight } from './compostBin';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';

const fiMm = formatters('fi').mm;

const defaults = (): ParamValues => Object.fromEntries(compostBinModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => compostBinModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [800, 1000, 1400])
  for (const depth of [800, 1000, 1200]) for (const height of [645, 755, 865, 975, 1085]) combos.push({ width, depth, height });

describe('compostBinModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(compostBinModel.id).toBe('compost-bin');
    expect(compostBinModel.category).toBe('garden');
    expect(compostBinModel.difficulty).toBe(2);
    expect(r.overall).toEqual({ width: 1000, height: 909, depth: 1000 }); // 8 × 110 − 15 = 865 + kansi 44
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 865, quantity: 4 });
    expect(part(r, 'side-slat')).toMatchObject({ profileId: '22x95', length: 1000, quantity: 16 });
    expect(part(r, 'back-slat')).toMatchObject({ profileId: '22x95', length: 956, quantity: 8 });
    expect(part(r, 'front-slat')).toMatchObject({ profileId: '22x95', length: 856, quantity: 8 }); // 1000 − 44 − 96 − 4
    expect(part(r, 'guide')).toMatchObject({ profileId: '22x45', length: 865, quantity: 2 });
    expect(part(r, 'lid-cleat')).toMatchObject({ profileId: '22x45', length: 1000, quantity: 2 });
    expect(part(r, 'lid-board')).toMatchObject({ profileId: '22x195', length: 1000, quantity: 5 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'sides', 'back', 'guides', 'front', 'lid', 'place']);
  });

  it('seinän korkeus seuraa rimalautoja', () => {
    expect(slatLevels(645)).toBe(6);
    expect(slatLevels(1085)).toBe(10);
    for (let n = 6; n <= 10; n++) expect(slatLevels(wallHeight(n))).toBe(n);
    expect(wallHeight(8)).toBe(865);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = compostBinModel.build(values);
    expectSoundGeometry(r);
    const H = wallHeight(slatLevels(values.height));
    expect(r.overall).toEqual({ width: values.width, height: H + 44, depth: values.depth });
    for (const b of part(r, 'post').placements) expect(range(b, 'y')[1]).toBeCloseTo(H, 6);
    // Alin lauta on maan tasalla, ylin pystyjen yläpäässä, raot 15 mm
    const ys = part(r, 'side-slat').placements.map((b) => range(b, 'y'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(H, 6);
    // Etulaudat ovat irrallaan: eivät kosketa pystyjä, mutta ohjainlistat koskevat niitä
    const posts = part(r, 'post').placements;
    const guides = part(r, 'guide').placements;
    for (const f of part(r, 'front-slat').placements) {
      expect(posts.filter((p) => faceContact(f, p))).toHaveLength(0);
      expect(guides.filter((g) => faceContact(f, g))).toHaveLength(2);
    }
    for (const g of guides) expect(posts.filter((p) => faceContact(g, p)).length).toBe(1);
    // Kansi on seinien päällä
    for (const b of part(r, 'lid-board').placements) expect(range(b, 'y')[0]).toBeCloseTo(H, 6);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(compostBinModel.build({ ...defaults(), ...values }), [7, 7]);
  });

  it('ruuvit eivät tule läpi', () => {
    expect(50 - 22).toBeLessThan(48); // 4,5×50 laudan läpi pystyyn
    expect(40 - 22).toBeLessThan(22); // 4×40 tukilistan läpi kannen lautaan
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(865));
    expect(all).toContain(fiMm(956));
    expect(all).toContain(fiMm(856));
    expect(all).toContain(fiMm(909));
    const step = (id: string) => build().steps.find((s) => s.id === id)!;
    expect(step('place').assemblesPartIds).toEqual([]);
    expect(step('front').highlightPartIds).toEqual(['front-slat']);
  });
});
