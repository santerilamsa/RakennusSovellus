import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { boardProfileFor, maxGlasses, wallBarModel } from './wallBar';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(wallBarModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => wallBarModel.build({ ...defaults(), ...over });

const part = (r: BuildResult, id: string) => {
  const p = r.parts.find((x) => x.id === id);
  if (!p) throw new Error(`osa puuttuu: ${id}`);
  return p;
};

const range = (b: Box, axis: 'x' | 'y' | 'z'): [number, number] => {
  const c = b[axis];
  const s = axis === 'x' ? b.sx : axis === 'y' ? b.sy : b.sz;
  return [c - s / 2, c + s / 2];
};

const overlap = (a: Box, b: Box, axis: 'x' | 'y' | 'z') => {
  const [a0, a1] = range(a, axis);
  const [b0, b1] = range(b, axis);
  return Math.min(a1, b1) - Math.max(a0, b0);
};

const intersects = (a: Box, b: Box) => (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > EPS);

const touches = (a: Box, b: Box) =>
  (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > -EPS) && !intersects(a, b);

/** Pintakosketus: kahdella akselilla aito päällekkäisyys (ei pelkkä särmä tai kulma). */
const faceContact = (a: Box, b: Box) =>
  touches(a, b) && (['x', 'y', 'z'] as const).filter((ax) => overlap(a, b, ax) > EPS).length === 2;

const allBoxes = (r: BuildResult) => r.parts.flatMap((p) => p.placements.map((b, i) => ({ label: `${p.id}#${i}`, b })));

const combos: ParamValues[] = [];
for (const width of [400, 500, 650, 900])
  for (const height of [500, 700, 1000])
    for (const depth of [120, 145, 150, 195])
      for (const glasses of [0, 1, 4, 6]) combos.push({ width, height, depth, glasses });

describe('wallBarModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(wallBarModel.category).toBe('storage');
    expect(r.overall).toEqual({ width: 500, height: 700, depth: 145 });
    expect(part(r, 'side')).toMatchObject({ profileId: '22x145', length: 700, quantity: 2 });
    expect(part(r, 'top')).toMatchObject({ length: 456, quantity: 1 });
    expect(part(r, 'back-rail')).toMatchObject({ profileId: '22x95', length: 456, quantity: 2 });
    expect(part(r, 'shelf')).toMatchObject({ profileId: '22x145', length: 456 });
    expect(part(r, 'shelf').placements[0].sz).toBe(123);
    expect(part(r, 'lip')).toMatchObject({ profileId: '22x120', length: 456 });
    // 4 lasipaikkaa = 4 rakoa = 5 rimaa
    expect(part(r, 'glass-slat')).toMatchObject({ profileId: '22x70', length: 145, quantity: 5 });
    expect(part(r, 'glass-spacer')).toMatchObject({ profileId: '22x45', length: 145, quantity: 5 });
    expect(r.steps.length).toBe(7);
  });

  it('mitat skaalautuvat parametreista', () => {
    const r = build({ width: 800, height: 900, depth: 195 });
    expect(part(r, 'side').length).toBe(900);
    expect(part(r, 'top').length).toBe(800 - 44);
    expect(part(r, 'lip').length).toBe(800 - 44);
    expect(part(r, 'glass-slat').length).toBe(195);
    expect(part(r, 'side').placements[0].sz).toBe(195);
    expect(part(build({ width: 810 }), 'shelf').length - part(build({ width: 800 }), 'shelf').length).toBe(10);
  });

  it('profiili valitaan syvyyden mukaan ja halkaisu näkyy nimessä', () => {
    expect(boardProfileFor(120).id).toBe('22x120');
    expect(boardProfileFor(121).id).toBe('22x145');
    expect(boardProfileFor(195).id).toBe('22x195');
    expect(part(build({ depth: 120 }), 'side').name).toBe('Sivulauta');
    expect(part(build({ depth: 120 }), 'shelf').name).toContain('halkaistu 98 mm');
    expect(part(build({ depth: 150 }), 'side')).toMatchObject({ profileId: '22x195' });
    expect(part(build({ depth: 150 }), 'side').name).toContain('halkaistu 150 mm');
  });

  it('lasipaikat: rakoja = lasipaikkoja, rimoja yksi enemmän, 0 = ei telinettä', () => {
    for (let glasses = 0; glasses <= 6; glasses++) {
      const r = build({ width: 900, glasses });
      const has = r.parts.some((p) => p.id === 'glass-slat');
      expect(has).toBe(glasses > 0);
      expect(r.parts.some((p) => p.id === 'glass-spacer')).toBe(glasses > 0);
      expect(r.steps.some((s) => s.id === 'rack')).toBe(glasses > 0);
      expect(r.fasteners.some((f) => f.fastenerId === 'screw-4x40')).toBe(glasses > 0);
      if (!has) {
        // Ilman telinettä hylly on sivujen alapään tasalla.
        expect(range(part(r, 'shelf').placements[0], 'y')[0]).toBeCloseTo(0, 6);
        continue;
      }
      const slats = [...part(r, 'glass-slat').placements].sort((a, b) => a.x - b.x);
      expect(slats.length).toBe(glasses + 1);
      for (let i = 1; i < slats.length; i++) {
        const gap = range(slats[i], 'x')[0] - range(slats[i - 1], 'x')[1];
        expect(gap).toBeCloseTo(18, 6);
      }
      // Välirimojen väli riittää lasin jalalle (≥ 65 mm)
      const spacers = [...part(r, 'glass-spacer').placements].sort((a, b) => a.x - b.x);
      for (let i = 1; i < spacers.length; i++)
        expect(range(spacers[i], 'x')[0] - range(spacers[i - 1], 'x')[1]).toBeGreaterThanOrEqual(65);
      // Rimat ulottuvat edestä taakse
      for (const s of slats) expect(s.sz).toBe(r.overall.depth);
    }
  });

  it('kapeaan baariin mahtuu vähemmän laseja, ja se kerrotaan', () => {
    expect(maxGlasses(356)).toBe(3);
    expect(maxGlasses(456)).toBe(4);
    const r = build({ width: 400, glasses: 6 });
    expect(part(r, 'glass-slat').quantity).toBe(4);
    expect(r.steps.find((s) => s.id === 'rack')!.text).toContain('enintään 3 lasipaikkaa (pyydetty 6)');
    expect(build({ width: 400, glasses: 3 }).steps.find((s) => s.id === 'rack')!.text).not.toContain('enintään');
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = wallBarModel.build(values);
    const boxes = allBoxes(r);

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
      const profile = PROFILES.find((pr) => pr.id === p.profileId);
      expect(profile, p.profileId).toBeDefined();
      for (const b of p.placements) {
        // Yksi sivu = sahauspituus, yksi = paksuus, kolmas ≤ profiilin leveys (halkaisu)
        const sizes = [b.sx, b.sy, b.sz];
        const li = sizes.findIndex((s) => Math.abs(s - p.length) < EPS);
        expect(li).toBeGreaterThanOrEqual(0);
        sizes.splice(li, 1);
        const ti = sizes.findIndex((s) => Math.abs(s - profile!.thickness) < EPS);
        expect(ti).toBeGreaterThanOrEqual(0);
        sizes.splice(ti, 1);
        expect(sizes[0]).toBeLessThanOrEqual(profile!.width);
      }
    }
    expect(optimizeCuts(r.parts).unplaceable).toEqual([]);

    // Ei leikkauksia
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(intersects(boxes[i].b, boxes[j].b), `${boxes[i].label} × ${boxes[j].label}`).toBe(false);

    // Yhtenäinen rakenne pintakosketuksin
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const i = queue.pop()!;
      boxes.forEach((o, j) => {
        if (!seen.has(j) && faceContact(boxes[i].b, o.b)) {
          seen.add(j);
          queue.push(j);
        }
      });
    }
    expect(seen.size).toBe(boxes.length);

    // Ulkomitat: takapinta seinää vasten z = −syvyys/2
    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(values.height, 6);
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-values.width / 2, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(values.width / 2, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-values.depth / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(values.depth / 2, 6);
    expect(r.overall).toEqual({ width: values.width, height: values.height, depth: values.depth });

    // Sivut koko korkeudelta ja syvyydeltä, takarimat seinää vasten
    for (const b of part(r, 'side').placements) {
      expect(b.sy).toBe(values.height);
      expect(b.sz).toBe(values.depth);
    }
    for (const b of part(r, 'back-rail').placements) expect(range(b, 'z')[0]).toBeCloseTo(-values.depth / 2, 6);

    // Vaakaosat sivujen välissä ja kosketuksissa molempiin sivuihin
    const sides = part(r, 'side').placements;
    for (const id of ['top', 'back-rail', 'shelf', 'lip'])
      for (const b of part(r, id).placements) for (const s of sides) expect(faceContact(b, s), id).toBe(true);

    // Reunalauta pohjalaudan edessä ja yli hyllyn
    const shelf = part(r, 'shelf').placements[0];
    const lip = part(r, 'lip').placements[0];
    expect(range(lip, 'z')[0]).toBeCloseTo(range(shelf, 'z')[1], 6);
    expect(range(lip, 'y')[1] - range(shelf, 'y')[1]).toBeGreaterThanOrEqual(95);

    // Pulloille jää tilaa (≥ 300 mm)
    expect(range(part(r, 'top').placements[0], 'y')[0] - range(shelf, 'y')[1]).toBeGreaterThanOrEqual(300);
  });

  it('ruuvit eivät tule läpi', () => {
    // 4,5×50 sivun (22) läpi päätypuuhun: 28 mm puuhun, vaakaosat ≥ 356 mm pitkiä
    expect(50 - 22).toBeLessThan(356);
    // 4×40 hyllyn / riman (22) läpi välirimaan (45): kummaltakin puolelta 18 mm, yhteensä < 45
    const r = build();
    const spacer = part(r, 'glass-spacer').placements[0];
    expect(2 * (40 - 22)).toBeLessThan(spacer.sy);
    // 4,5×50 ylälaudan läpi takariman syrjään (95): 28 mm
    expect(50 - 22).toBeLessThan(part(r, 'back-rail').placements[0].sy);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), glasses: 0 }, { ...defaults(), width: 900, glasses: 6 }]) {
      const r = wallBarModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      expect(r.fasteners.find((f) => f.fastenerId === 'wall-plug-8')?.quantity).toBe(2);
      for (const t of r.toolIds) expect(toolIds.has(t), t).toBe(true);

      expect(r.steps.length).toBeGreaterThanOrEqual(6);
      expect(r.steps.length).toBeLessThanOrEqual(9);
      for (const s of r.steps) {
        expect(s.text.length).toBeGreaterThan(20);
        expect(s.highlightPartIds.length).toBeGreaterThan(0);
        for (const id of s.highlightPartIds) expect(partIds.has(id), id).toBe(true);
        expect(s.toolIds.length).toBeGreaterThan(0);
        for (const t of s.toolIds) expect(r.toolIds).toContain(t);
      }
      expect(new Set(r.steps.map((s) => s.id)).size).toBe(r.steps.length);
    }
  });

  it('vaiheissa on todelliset mitat ja tulppa mainitaan', () => {
    const r = build({ width: 600, height: 800, depth: 145, glasses: 4 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('800 mm'); // sivulaudat
    expect(all).toContain('556 mm'); // vaakaosat 600 − 44
    expect(all).toContain('123 mm'); // pohjalauta 145 − 22
    expect(all).toContain('18 mm rako');
    expect(all).toContain('Rakoja on 4');
    expect(r.steps.find((s) => s.id === 'mount')!.text).toMatch(/tulppa/);
    expect(r.steps.find((s) => s.id === 'finish')!.text).toMatch(/kaasupolttimella/);
  });
});
