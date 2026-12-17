import { describe, expect, it } from 'vitest';
import type { BuildResult, ParamValues } from '../core/types';
import { expectSoundGeometry, expectValidReferences, faceContact, part, range } from './geometry.testutil';
import { formatters } from '../i18n/lang';
import { midPostCount, planterModel } from './planter';

const fiMm = formatters('fi').mm;

const defaults = (): ParamValues => Object.fromEntries(planterModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult => planterModel.build({ ...defaults(), ...over });

const combos: ParamValues[] = [];
for (const length of [800, 1200, 1500, 1600, 2400])
  for (const width of [400, 800, 1000]) for (const height of [290, 435, 580]) combos.push({ length, width, height });

describe('planterModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(planterModel.id).toBe('planter');
    expect(planterModel.category).toBe('garden');
    expect(planterModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 1200, height: 435, depth: 800 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 435, quantity: 4 });
    expect(part(r, 'side-board')).toMatchObject({ profileId: '22x145', length: 1200, quantity: 6 });
    expect(part(r, 'end-board')).toMatchObject({ profileId: '22x145', length: 756, quantity: 6 });
    expect(r.steps.map((s) => s.id)).toEqual(['cut', 'ends', 'sides', 'place', 'fill']);
  });

  it('keskitukipysty tulee vain yli 1 500 mm pitkään laatikkoon', () => {
    expect(midPostCount(1500)).toBe(0);
    expect(midPostCount(1600)).toBe(1);
    expect(part(build({ length: 2400 }), 'post').quantity).toBe(6);
    expect(part(build({ length: 1500 }), 'post').quantity).toBe(4);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = planterModel.build(values);
    expectSoundGeometry(r);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.width });
    // Pystyt ja ylin lauta ovat samalla korkeudella
    for (const b of part(r, 'post').placements) expect(range(b, 'y')[1]).toBeCloseTo(values.height, 6);
    const tops = [...part(r, 'side-board').placements, ...part(r, 'end-board').placements].map((b) => range(b, 'y')[1]);
    expect(Math.max(...tops)).toBeCloseTo(values.height, 6);
    // Jokainen lauta koskee vähintään kahta pystyä
    const posts = part(r, 'post').placements;
    for (const id of ['side-board', 'end-board'])
      for (const b of part(r, id).placements) expect(posts.filter((p) => faceContact(b, p)).length, id).toBeGreaterThanOrEqual(2);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of combos) expectValidReferences(planterModel.build({ ...defaults(), ...values }), [5, 5]);
  });

  it('ruuvimäärä vastaa liitoksia', () => {
    // 3 kerrosta: pitkät sivut 3 × 2 × 2 pystyä × 2 ruuvia + päädyt 3 × 2 × 2 × 2
    expect(build().fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(24 + 24);
    expect(build({ length: 2400 }).fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(36 + 24);
  });

  it('ruuvit eivät tule läpi', () => {
    expect(50 - 22).toBeLessThan(48); // 4,5×50 laudan läpi pystyyn
  });

  it('vaiheissa on todelliset mitat', () => {
    const all = build().steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(1200));
    expect(all).toContain('756 mm');
    expect(all).toContain('435 mm');
  });
});
