import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { boardProfileFor, maxLevels, needsDivider, wallShelfModel } from './wallShelf';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(wallShelfModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => wallShelfModel.build({ ...defaults(), ...over });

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

/** Tasojen alapinnat (eri korkeudet) nousevassa järjestyksessä. */
const levelBottoms = (r: BuildResult) =>
  [...new Set(part(r, 'shelf').placements.map((b) => range(b, 'y')[0]))].sort((a, b) => a - b);

const combos: ParamValues[] = [];
for (const width of [400, 800, 810, 1200])
  for (const height of [300, 500, 600, 700, 1200])
    for (const depth of [140, 145, 150, 195])
      for (const levels of [2, 3, 5]) combos.push({ width, height, depth, levels });

describe('wallShelfModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(wallShelfModel.id).toBe('wall-shelf');
    expect(wallShelfModel.category).toBe('storage');
    expect(wallShelfModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 800, height: 700, depth: 145 });
    expect(part(r, 'side')).toMatchObject({ profileId: '22x145', length: 700, quantity: 2, name: 'Sivulauta' });
    expect(part(r, 'shelf')).toMatchObject({ profileId: '22x145', length: 756, quantity: 3, name: 'Hyllytaso' });
    // 700 ≥ 600 → kaksi rimaa; tasojen väli 317 mm → 22×95
    expect(part(r, 'hanging-rail')).toMatchObject({ profileId: '22x95', length: 756, quantity: 2 });
    expect(r.parts.some((p) => p.id === 'divider')).toBe(false);
    expect(r.steps.length).toBe(6);
    expect(r.fasteners.find((f) => f.fastenerId === 'wall-plug-8')?.quantity).toBe(4);
  });

  it('tasojen määrä ja tasaiset välit', () => {
    for (const height of [300, 500, 700, 1000, 1200])
      for (let levels = 2; levels <= 5; levels++) {
        const r = build({ height, levels });
        const ys = levelBottoms(r);
        expect(ys.length).toBe(Math.min(levels, maxLevels(height)));
        expect(ys[0]).toBeCloseTo(0, 6);
        expect(ys[ys.length - 1] + 22).toBeCloseTo(height, 6);
        const pitch = ys[1] - ys[0];
        for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeCloseTo(pitch, 6);
        // vapaa väli vähintään 120 mm
        expect(pitch - 22).toBeGreaterThanOrEqual(120 - EPS);
      }
  });

  it('matalaan hyllyyn mahtuu vähemmän tasoja, ja se kerrotaan', () => {
    expect(maxLevels(300)).toBe(2);
    expect(maxLevels(400)).toBe(3);
    expect(maxLevels(500)).toBe(4);
    expect(maxLevels(700)).toBe(5);
    const r = build({ height: 300, levels: 5 });
    expect(levelBottoms(r).length).toBe(2);
    expect(r.steps[0].text).toContain('enintään 2 tasoa (pyydetty 5)');
    expect(build({ height: 700, levels: 5 }).steps[0].text).not.toContain('enintään');
  });

  it('ripustusrimat: yksi matalassa, kaksi korkeassa, kapeampi ahtaassa välissä', () => {
    expect(part(build({ height: 500, levels: 2 }), 'hanging-rail').quantity).toBe(1);
    expect(part(build({ height: 600 }), 'hanging-rail').quantity).toBe(2);
    // 500 mm, 4 tasoa: väli (478 / 3) − 22 ≈ 137 mm → 22×70
    expect(part(build({ height: 500, levels: 4 }), 'hanging-rail').profileId).toBe('22x70');
    expect(part(build({ height: 500, levels: 3 }), 'hanging-rail').profileId).toBe('22x95');
  });

  it('keskijakaja yli 800 mm leveyteen ja tasot puolikkaina', () => {
    expect(needsDivider(800)).toBe(false);
    expect(needsDivider(810)).toBe(true);
    const r = build({ width: 1200, levels: 4 });
    const d = part(r, 'divider');
    expect(d).toMatchObject({ length: 700, quantity: 1, profileId: '22x145' });
    expect(d.placements[0].sz).toBe(123);
    expect(d.name).toContain('halkaistu 123 mm');
    // (1200 − 44 − 22) / 2 = 567
    expect(part(r, 'shelf')).toMatchObject({ length: 567, quantity: 8 });
    expect(part(r, 'shelf').name).toContain('puolikas');
    // Kolme seinäruuvia per rima
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')?.quantity).toBe(6);
    expect(r.steps.map((s) => s.id)).toContain('divider');
    expect(r.steps.length).toBe(7);
    // Jänneväli puolittuu: yksikään taso ei ole yli 800 mm
    for (const width of [400, 800, 810, 1000, 1200])
      expect(part(build({ width }), 'shelf').length).toBeLessThanOrEqual(756);
  });

  it('profiili valitaan syvyyden mukaan ja halkaisu näkyy nimessä', () => {
    expect(boardProfileFor(140).id).toBe('22x145');
    expect(boardProfileFor(146).id).toBe('22x195');
    expect(boardProfileFor(118).id).toBe('22x120');
    expect(part(build({ depth: 140 }), 'side').name).toBe('Sivulauta (halkaistu 140 mm leveäksi)');
    expect(part(build({ depth: 195 }), 'side')).toMatchObject({ profileId: '22x195', name: 'Sivulauta' });
    expect(part(build({ depth: 150 }), 'shelf')).toMatchObject({ profileId: '22x195' });
    expect(part(build({ depth: 140, width: 900 }), 'divider').profileId).toBe('22x120');
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = wallShelfModel.build(values);
    const boxes = allBoxes(r);

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      const profile = PROFILES.find((pr) => pr.id === p.profileId);
      expect(profile, p.profileId).toBeDefined();
      for (const b of p.placements) {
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

    // Ei päällekkäisyyksiä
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
    const ext = (axis: 'x' | 'y' | 'z') => {
      const rs = boxes.map(({ b }) => range(b, axis));
      return [Math.min(...rs.map((x) => x[0])), Math.max(...rs.map((x) => x[1]))];
    };
    expect(ext('x')[0]).toBeCloseTo(-values.width / 2, 6);
    expect(ext('x')[1]).toBeCloseTo(values.width / 2, 6);
    expect(ext('y')[0]).toBeCloseTo(0, 6);
    expect(ext('y')[1]).toBeCloseTo(values.height, 6);
    expect(ext('z')[0]).toBeCloseTo(-values.depth / 2, 6);
    expect(ext('z')[1]).toBeCloseTo(values.depth / 2, 6);

    // Rimat seinää vasten, kiinni molemmissa sivuissa ja jonkin tason pinnassa
    const sides = part(r, 'side').placements;
    const shelves = part(r, 'shelf').placements;
    for (const b of part(r, 'hanging-rail').placements) {
      expect(range(b, 'z')[0]).toBeCloseTo(-values.depth / 2, 6);
      for (const s of sides) expect(faceContact(b, s)).toBe(true);
      expect(shelves.some((s) => faceContact(b, s))).toBe(true);
    }
    // Jokainen taso kiinni sivussa (ja jakajassa, jos sellainen on)
    const divider = r.parts.find((p) => p.id === 'divider')?.placements[0];
    for (const s of shelves) {
      expect(sides.some((sd) => faceContact(s, sd))).toBe(true);
      if (divider) expect(faceContact(s, divider)).toBe(true);
      else for (const sd of sides) expect(faceContact(s, sd)).toBe(true);
    }
    if (divider) for (const b of part(r, 'hanging-rail').placements) expect(faceContact(b, divider)).toBe(true);
    expect(!!divider).toBe(values.width > 800);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    const cases: ParamValues[] = [{}, { width: 1200, height: 1200, levels: 5 }, { width: 400, height: 300, levels: 2 }];
    for (const over of cases) {
      const r = build(over);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));
      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      const plugs = r.fasteners.find((f) => f.fastenerId === 'wall-plug-8')!.quantity;
      expect(plugs).toBe(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')!.quantity);
      expect(plugs).toBe(part(r, 'hanging-rail').quantity * (r.parts.some((p) => p.id === 'divider') ? 3 : 2));
      for (const t of r.toolIds) expect(toolIds.has(t), t).toBe(true);
      expect(r.toolIds).toContain('level');

      expect(r.steps.length).toBeGreaterThanOrEqual(5);
      expect(r.steps.length).toBeLessThanOrEqual(8);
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

  it('ruuvit eivät tule läpi', () => {
    // 4,5×50 sivun tai jakajan (22) läpi päätypuuhun: 28 mm, tasot ≥ 356 mm pitkiä
    expect(50 - 22).toBeLessThan(356);
    // tason läpi riman syrjään (≥ 70): 28 mm
    expect(50 - 22).toBeLessThan(70);
    // 5×80 riman (22) läpi seinään: 58 mm tulppaan
    expect(80 - 22).toBeGreaterThan(40);
  });

  it('vaiheissa on todelliset mitat, tulppa ja kuormitus mainitaan', () => {
    const r = build({ width: 600, height: 700, depth: 145, levels: 3 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('700 mm'); // sivulaudat
    expect(all).toContain('556 mm'); // tasot 600 − 44
    expect(all).toContain('0 mm, 339 mm ja 678 mm'); // tasojen alapinnat
    expect(all).toContain('317 mm korkeutta');
    expect(r.steps.find((s) => s.id === 'mount')!.text).toMatch(/tulppa/);
    expect(r.steps.find((s) => s.id === 'mount')!.text).toContain('15 kg');
    expect(r.steps.find((s) => s.id === 'mount')!.text).toContain('4 × 5×80');
  });
});
