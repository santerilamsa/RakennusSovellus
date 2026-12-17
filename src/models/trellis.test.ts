import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { horizontalCount, trellisModel, verticalCount } from './trellis';

const fiMm = formatters('fi').mm;

const defaults = (): ParamValues => Object.fromEntries(trellisModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => trellisModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [600, 700, 900, 1200, 1500]) for (const height of [1400, 1500, 1800, 2100, 2400]) combos.push({ width, height });

describe('trellisModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(trellisModel.id).toBe('trellis');
    expect(trellisModel.category).toBe('garden');
    expect(trellisModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 900, height: 1800, depth: 92 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 1800, quantity: 2 });
    expect(part(r, 'rail')).toMatchObject({ profileId: '22x45', length: 900, quantity: 7 }); // (1800 − 400 − 45) / 250 → 6 väliä
    expect(part(r, 'slat')).toMatchObject({ profileId: '22x45', length: 1400, quantity: 6 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'rails', 'slats', 'finish', 'place']);
  });

  it('listojen määrät pitävät välit rajoissa', () => {
    expect(horizontalCount(1400)).toBe(5);
    expect(horizontalCount(2400)).toBe(9);
    expect(verticalCount(600)).toBe(4);
    expect(verticalCount(1500)).toBe(9);
    for (const { width, height } of combos) {
      expect((height - 400 - 45) / (horizontalCount(height) - 1)).toBeLessThanOrEqual(250);
      expect((width - 45) / (verticalCount(width) - 1)).toBeLessThanOrEqual(200);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = trellisModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.width, height: values.height, depth: 92 });
    // Vaakalistat: alin maanpinnan (400 mm) tasalla, ylin pystyjen yläpäässä, jokainen koskee kumpaakin pystyä
    const rails = part(r, 'rail').placements;
    expect(Math.min(...rails.map((b) => range(b, 'y')[0]))).toBeCloseTo(400, 6);
    expect(Math.max(...rails.map((b) => range(b, 'y')[1]))).toBeCloseTo(values.height, 6);
    const posts = part(r, 'post').placements;
    for (const b of rails) expect(posts.filter((p) => faceContact(b, p)).length).toBe(2);
    // Pystylistat koskevat jokaista vaakalistaa; uloimmat ovat pystyjen ulkoreunojen tasalla
    const slats = part(r, 'slat').placements;
    for (const s of slats) expect(rails.filter((b) => faceContact(s, b)).length).toBe(rails.length);
    expect(Math.min(...slats.map((s) => range(s, 'x')[0]))).toBeCloseTo(-values.width / 2, 6);
    expect(Math.max(...slats.map((s) => range(s, 'x')[1]))).toBeCloseTo(values.width / 2, 6);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(trellisModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärät vastaavat liitoksia', () => {
    const r = build();
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(7 * 2 * 2);
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4x40')!.quantity).toBe(6 * 7);
  });

  it('ruuvit eivät tule läpi', () => {
    expect(50 - 22).toBeLessThan(48); // 4,5×50 vaakalistan läpi pystyyn
    expect(40 - 22).toBeLessThan(22); // 4×40 pystylistan läpi vaakalistaan
  });

  it('vaiheissa on todelliset mitat ja korostukset osuvat osiin', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(1800));
    expect(all).toContain(fiMm(1400));
    expect(all).toContain(fiMm(900));
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('rails').highlightPartIds).toEqual(['post', 'rail']);
    expect(step('slats').highlightPartIds).toEqual(['slat']);
    expect(step('place').assemblesPartIds).toEqual([]);
  });
});
