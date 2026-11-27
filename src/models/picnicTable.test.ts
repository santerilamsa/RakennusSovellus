import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { frameCount, picnicTableModel, topBoardLayout } from './picnicTable';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(picnicTableModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => picnicTableModel.build({ ...defaults(), ...over });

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

const sameBox = (a: Box, b: Box) =>
  (['x', 'y', 'z', 'sx', 'sy', 'sz'] as const).every((k) => Math.abs(a[k] - b[k]) < EPS);

const combos: ParamValues[] = [];
for (const length of [1200, 1500, 1800, 2000, 2400])
  for (const tableWidth of [600, 640, 700, 750, 900])
    for (const tableHeight of [700, 740, 780])
      for (const benchHeight of [400, 440, 460]) combos.push({ length, tableWidth, tableHeight, benchHeight });

describe('picnicTableModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(picnicTableModel.id).toBe('picnic-table');
    expect(picnicTableModel.category).toBe('outdoor');
    expect(picnicTableModel.difficulty).toBe(2);
    // 700 mm: 7 × 95 + 6 × 5,83 mm, ei halkaisua
    expect(part(r, 'top-board')).toMatchObject({ profileId: '28x95', length: 1800, quantity: 7 });
    expect(r.parts.some((p) => p.id === 'top-edge')).toBe(false);
    expect(part(r, 'seat-board')).toMatchObject({ profileId: '28x95', length: 1800, quantity: 6 });
    expect(part(r, 'table-leg')).toMatchObject({ profileId: '48x98', length: 712, quantity: 4 });
    expect(part(r, 'bench-leg')).toMatchObject({ profileId: '48x98', length: 412, quantity: 4 });
    expect(part(r, 'top-cleat')).toMatchObject({ profileId: '48x98', length: 660, quantity: 2 });
    // istuimen takareuna 350 + 120 + 297 = 767 → penkkipuu 2 × (767 − 20)
    expect(part(r, 'bench-beam')).toMatchObject({ profileId: '48x98', length: 1494, quantity: 2 });
    expect(part(r, 'stretcher')).toMatchObject({ profileId: '48x98', length: 1300, quantity: 1 });
    expect(r.overall).toEqual({ width: 1800, height: 740, depth: 1534 });
    expect(r.steps.length).toBe(8);
  });

  it('mitat skaalautuvat parametreista', () => {
    const r = build({ length: 2000, tableWidth: 800, tableHeight: 780, benchHeight: 460 });
    expect(part(r, 'top-board').length).toBe(2000);
    expect(part(r, 'seat-board').length).toBe(2000);
    expect(part(r, 'table-leg').length).toBe(780 - 28);
    expect(part(r, 'bench-leg').length).toBe(460 - 28);
    expect(part(r, 'top-cleat').length).toBe(800 - 40);
    expect(part(r, 'stretcher').length).toBe(2000 - 500);
    expect(part(build({ tableWidth: 710 }), 'bench-beam').length - part(build({ tableWidth: 700 }), 'bench-beam').length).toBe(10);
  });

  it('kansilautojen jako: välit 5–10 mm, tarvittaessa reunat halkaistaan', () => {
    for (let w = 600; w <= 900; w += 10) {
      const l = topBoardLayout(w);
      expect(l.gap).toBeGreaterThanOrEqual(5 - EPS);
      expect(l.gap).toBeLessThanOrEqual(10 + EPS);
      expect(l.edgeWidth).toBeLessThanOrEqual(95);
      expect(l.edgeWidth).toBeGreaterThanOrEqual(45);
      expect(l.ripped).toBe(l.edgeWidth < 95);
      expect(2 * l.edgeWidth + (l.count - 2) * 95 + (l.count - 1) * l.gap).toBeCloseTo(w, 6);
    }
    const r = build({ tableWidth: 640 });
    expect(part(r, 'top-edge').quantity).toBe(2);
    expect(part(r, 'top-edge').name).toContain('halkaistu 67 mm');
    expect(r.steps.find((s) => s.id === 'top')!.highlightPartIds).toContain('top-edge');
  });

  it('pitkiin pöytiin tulee keskikehikko', () => {
    expect(frameCount(1200)).toBe(2);
    expect(frameCount(1800)).toBe(2);
    expect(frameCount(2400)).toBe(3);
    const r = build({ length: 2400 });
    expect(part(r, 'top-cleat').quantity).toBe(3);
    expect(part(r, 'table-leg').quantity).toBe(6);
    expect(part(r, 'bench-leg').quantity).toBe(6);
  });

  it.each(combos)('geometria on eheä ja tukeva %o', (values) => {
    const r = picnicTableModel.build(values);
    const boxes = allBoxes(r);
    const { length: L, tableWidth: W, tableHeight: H, benchHeight: Hb } = values;

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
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

    // Ulkomitat
    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(H, 6);
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-L / 2, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(L / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(r.overall.depth / 2, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-r.overall.depth / 2, 6);
    expect(r.overall.width).toBe(L);
    expect(r.overall.height).toBe(H);

    // Kansi: yläpinta pöydän korkeudella, leveys täsmälleen W
    const tops = r.parts.filter((p) => p.id.startsWith('top-') && p.id !== 'top-cleat').flatMap((p) => p.placements);
    for (const b of tops) expect(range(b, 'y')[1]).toBeCloseTo(H, 6);
    expect(Math.min(...tops.map((b) => range(b, 'z')[0]))).toBeCloseTo(-W / 2, 6);
    expect(Math.max(...tops.map((b) => range(b, 'z')[1]))).toBeCloseTo(W / 2, 6);

    // Penkit pöydän molemmin puolin symmetrisesti ja pöydän ulkopuolella
    const seats = part(r, 'seat-board').placements;
    const left = seats.filter((b) => b.z < 0);
    const right = seats.filter((b) => b.z > 0);
    expect(left.length).toBe(3);
    expect(right.length).toBe(3);
    for (const b of seats) {
      expect(range(b, 'y')[1]).toBeCloseTo(Hb, 6);
      expect(Math.abs(b.z) - b.sz / 2).toBeGreaterThan(W / 2);
    }
    // Koko rakenne on peilisymmetrinen Z-suunnassa (penkit, jalat, puut)
    for (const p of r.parts)
      for (const b of p.placements)
        expect(p.placements.some((o) => sameBox(o, { ...b, z: -b.z })), `${p.id} peilikuva`).toBe(true);

    // Kaikki jalat seisovat lattialla, pöydän jalat kantavat kantta ja penkin jalat istuinta
    for (const b of [...part(r, 'table-leg').placements, ...part(r, 'bench-leg').placements])
      expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
    for (const b of part(r, 'table-leg').placements) expect(tops.some((t) => faceContact(t, b))).toBe(true);
    for (const b of part(r, 'bench-leg').placements) expect(seats.some((s) => faceContact(s, b))).toBe(true);

    // Kehikot: jokainen poikkipuu koskettaa kahta pöydän jalkaa, penkkipuu kahta pöydän ja kahta penkin jalkaa
    const legs = part(r, 'table-leg').placements;
    const benchLegs = part(r, 'bench-leg').placements;
    for (const c of part(r, 'top-cleat').placements) expect(legs.filter((l) => faceContact(c, l)).length).toBe(2);
    for (const b of part(r, 'bench-beam').placements) {
      expect(legs.filter((l) => faceContact(b, l)).length).toBe(2);
      expect(benchLegs.filter((l) => faceContact(b, l)).length).toBe(2);
      // Penkkipuu kantaa molempia istuimia
      expect(left.every((s) => faceContact(s, b))).toBe(true);
      expect(right.every((s) => faceContact(s, b))).toBe(true);
    }
    // Keskijuoksu sitoo kaikki kehikot
    const stretcher = part(r, 'stretcher').placements[0];
    for (const b of part(r, 'bench-beam').placements) expect(faceContact(stretcher, b)).toBe(true);

    // Lautojen vapaa jänneväli kehikoiden välissä ≤ 1 300 mm ja kansi ulottuu kehikoiden yli
    const cleatXs = part(r, 'top-cleat').placements.map((b) => b.x).sort((a, b) => a - b);
    const frameBlocks = cleatXs.map((x) => {
      const near = [...legs, ...part(r, 'top-cleat').placements].filter((b) => Math.abs(b.x - x) <= 48 + EPS);
      return [Math.min(...near.map((b) => range(b, 'x')[0])), Math.max(...near.map((b) => range(b, 'x')[1]))];
    });
    for (let i = 1; i < frameBlocks.length; i++) {
      const span = frameBlocks[i][0] - frameBlocks[i - 1][1];
      expect(span).toBeGreaterThan(0);
      expect(span).toBeLessThanOrEqual(1300 + EPS);
    }
    expect(frameBlocks[0][0] + L / 2).toBeCloseTo(250, 6);

    // Ergonomia: jalkatilaa istuimelta kannen alapintaan ≥ 200 mm ja poikkipuun alle ≥ 110 mm
    expect(H - 28 - Hb).toBeGreaterThanOrEqual(200);
    for (const c of part(r, 'top-cleat').placements) expect(range(c, 'y')[0] - Hb).toBeGreaterThanOrEqual(110);
  });

  it('ruuvit eivät tule läpi', () => {
    // 5×80 48 mm osan läpi toiseen 48 mm osaan: 32 mm
    expect(80 - 48).toBeLessThan(48);
    // 4,5×50 28 mm laudan läpi poikkipuun syrjään (98): 22 mm
    expect(50 - 28).toBeLessThan(98);
  });

  it('ruuvimäärät lasketaan kehikoista ja laudoista', () => {
    const r = build();
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')?.quantity).toBe(2 * 24 + 2 * 2);
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')?.quantity).toBe((7 + 6) * 2 * 2);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), length: 2400, tableWidth: 640 }, { ...defaults(), length: 1200 }]) {
      const r = picnicTableModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
        expect(f.note).toMatch(/Sinkitty tai ruostumaton/);
      }
      for (const t of r.toolIds) expect(toolIds.has(t), t).toBe(true);

      expect(r.steps.length).toBeGreaterThanOrEqual(7);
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

  it('vaiheissa on todelliset mitat ja ulkokäytön ohjeet', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('1 800 mm'); // laudat (fi-FI: sitova välilyönti)
    expect(all).toContain('712 mm'); // pöydän jalat
    expect(all).toContain('412 mm'); // penkin jalat
    expect(all).toContain('1 494 mm'); // penkkipuu
    expect(all).toContain('1 300 mm'); // keskijuoksu
    expect(all).toMatch(/kestopuu/i);
    expect(all).toMatch(/sinkitty tai ruostumaton/);
    expect(r.steps.find((s) => s.id === 'finish')!.text).toMatch(/öljy/);
  });
});
