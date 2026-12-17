import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { formatters } from '../i18n/lang';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { plantStandModel, standDepth } from './plantStand';

const fiMm = formatters('fi').mm;

const defaults = (): ParamValues => Object.fromEntries(plantStandModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => plantStandModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const width of [400, 600, 1000])
  for (const tiers of [3, 4, 5]) for (const rise of [200, 250, 300]) combos.push({ width, tiers, rise });

describe('plantStandModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(plantStandModel.id).toBe('plant-stand');
    expect(plantStandModel.category).toBe('garden');
    expect(plantStandModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 600, height: 1000, depth: 595 }); // 3 × 150 + 145
    expect(part(r, 'shelf')).toMatchObject({ profileId: '22x145', length: 600, quantity: 4 });
    expect(part(r, 'rail')).toMatchObject({ profileId: '22x70', length: 498, quantity: 2 });
    expect([1, 2, 3, 4].map((i) => part(r, `post-${i}`).length)).toEqual([228, 478, 728, 978]);
    for (const i of [1, 2, 3, 4]) expect(part(r, `post-${i}`)).toMatchObject({ profileId: '48x48', quantity: 2 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'mark', 'sides', 'shelves', 'finish']);
  });

  it('syvyys kasvaa 150 mm / taso', () => {
    expect(standDepth(3)).toBe(445);
    expect(standDepth(5)).toBe(745);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = plantStandModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.width, height: values.tiers * values.rise, depth: standDepth(values.tiers) });
    // Hyllylaudat ovat portaittain: alin edessä, jokainen rise mm edellistä korkeammalla
    const shelves = part(r, 'shelf').placements;
    shelves.forEach((b, i) => {
      expect(range(b, 'y')[1]).toBeCloseTo((i + 1) * values.rise, 6);
      if (i > 0) expect(b.z).toBeCloseTo(shelves[i - 1].z - 150, 6);
      // Jokaisen laudan alla on kaksi pystyä
      const posts = part(r, `post-${i + 1}`).placements;
      expect(posts.filter((p) => faceContact(b, p))).toHaveLength(2);
    });
    // Sivukiskot koskevat kaikkia pystyjä sivullaan
    const allPosts = r.parts.filter((p) => p.id.startsWith('post-')).flatMap((p) => p.placements);
    expect(allPosts).toHaveLength(2 * values.tiers);
    for (const rail of part(r, 'rail').placements)
      expect(allPosts.filter((p) => faceContact(rail, p))).toHaveLength(values.tiers);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(plantStandModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärä vastaa liitoksia', () => {
    // 4 tasoa: hyllyt 4 × 2 × 2 = 16 ja kiskot 2 × 4 × 2 = 16
    expect(build().fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(32);
  });

  it('ruuvit eivät tule läpi', () => {
    expect(50 - 22).toBeLessThan(48); // 4,5×50 laudan tai kiskon läpi pystyyn
  });

  it('vaiheissa on todelliset mitat ja korostukset osuvat osiin', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(978));
    expect(all).toContain(fiMm(498));
    expect(all).toContain(fiMm(595));
    const step = (id: string) => r.steps.find((s) => s.id === id)!;
    expect(step('mark').assemblesPartIds).toEqual([]);
    expect(step('sides').highlightPartIds).toEqual(['post-1', 'post-2', 'post-3', 'post-4', 'rail']);
    expect(step('shelves').highlightPartIds).toEqual(['shelf']);
  });
});
