import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { ARM_ABOVE_SEAT, backSlatLayout, outdoorChairModel, seatSlatLayout } from './outdoorChair';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(outdoorChairModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => outdoorChairModel.build({ ...defaults(), ...over });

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
for (const seatWidth of [500, 600, 650, 700])
  for (const seatHeight of [350, 400, 450])
    for (const seatDepth of [450, 520, 560, 600])
      for (const backHeight of [450, 550, 650]) combos.push({ seatWidth, seatHeight, seatDepth, backHeight });

describe('outdoorChairModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(outdoorChairModel.id).toBe('outdoor-chair');
    expect(outdoorChairModel.category).toBe('outdoor');
    expect(outdoorChairModel.difficulty).toBe(2);
    // leveys 600 + 2 × 145, korkeus 400 + 550, syvyys 520 + 98 + 22 + 40
    expect(r.overall).toEqual({ width: 890, height: 950, depth: 680 });
    expect(part(r, 'seat-rail')).toMatchObject({ profileId: '48x98', length: 640, quantity: 2 });
    expect(part(r, 'stretcher')).toMatchObject({ profileId: '48x98', length: 640, quantity: 2 });
    expect(part(r, 'seat-cross')).toMatchObject({ profileId: '48x98', length: 504, quantity: 2 });
    expect(part(r, 'back-rail')).toMatchObject({ profileId: '48x98', length: 504, quantity: 2 });
    // jalat lattiasta käsinojan alapintaan: 400 + 230 − 22
    expect(part(r, 'front-leg')).toMatchObject({ profileId: '48x98', length: 608, quantity: 2 });
    expect(part(r, 'rear-leg')).toMatchObject({ profileId: '48x98', length: 608, quantity: 2 });
    // pystypuu ja selkälauta istuinkehyksen yläpinnasta selkänojan yläpintaan: 550 + 28
    expect(part(r, 'back-upright')).toMatchObject({ profileId: '48x98', length: 578, quantity: 2 });
    expect(part(r, 'back-slat')).toMatchObject({ profileId: '22x95', length: 578, quantity: 5 });
    expect(part(r, 'seat-slat')).toMatchObject({ profileId: '28x95', length: 600, quantity: 5 });
    expect(part(r, 'armrest')).toMatchObject({ profileId: '22x145', length: 680, quantity: 2 });
    expect(r.steps.length).toBe(9);
  });

  it('mitat skaalautuvat parametreista', () => {
    const a = build({ seatWidth: 650, seatHeight: 450, seatDepth: 600, backHeight: 650 });
    expect(part(a, 'seat-slat').length).toBe(650);
    expect(part(a, 'seat-cross').length).toBe(650 - 96);
    expect(part(a, 'front-leg').length).toBe(450 + ARM_ABOVE_SEAT - 22);
    expect(part(a, 'seat-rail').length).toBe(600 + 120);
    expect(part(a, 'back-slat').length).toBe(650 + 28);
    expect(a.overall).toEqual({ width: 650 + 290, height: 450 + 650, depth: 600 + 160 });
    expect(part(build({ seatWidth: 610 }), 'back-rail').length - part(build({ seatWidth: 600 }), 'back-rail').length).toBe(10);
  });

  it('rimojen määrä ja raot', () => {
    expect(seatSlatLayout(450)).toMatchObject({ count: 4 });
    expect(seatSlatLayout(520).count).toBe(5);
    expect(seatSlatLayout(600).count).toBe(6);
    expect(backSlatLayout(500).count).toBe(4);
    expect(backSlatLayout(600).count).toBe(5);
    expect(backSlatLayout(700).count).toBe(6);
    for (let d = 450; d <= 600; d += 5) {
      const { gap } = seatSlatLayout(d);
      expect(gap).toBeGreaterThanOrEqual(6 - EPS);
      expect(gap).toBeLessThanOrEqual(40); // 95 mm:n rimoilla raon koko hyppää rimamäärän vaihtuessa
    }
    for (let w = 500; w <= 700; w += 5) {
      const { gap } = backSlatLayout(w);
      expect(gap).toBeGreaterThanOrEqual(10 - EPS);
      expect(gap).toBeLessThanOrEqual(45);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = outdoorChairModel.build(values);
    const boxes = allBoxes(r);
    const { seatWidth: SW, seatHeight: SH, seatDepth: SD, backHeight: BH } = values;

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
      const profile = PROFILES.find((pr) => pr.id === p.profileId);
      expect(profile, p.profileId).toBeDefined();
      for (const b of p.placements) {
        // Yksi sivu = sahauspituus, yksi = paksuus, kolmas = profiilin leveys (ei halkaisuja)
        const sizes = [b.sx, b.sy, b.sz];
        const li = sizes.findIndex((s) => Math.abs(s - p.length) < EPS);
        expect(li).toBeGreaterThanOrEqual(0);
        sizes.splice(li, 1);
        const ti = sizes.findIndex((s) => Math.abs(s - profile!.thickness) < EPS);
        expect(ti).toBeGreaterThanOrEqual(0);
        sizes.splice(ti, 1);
        expect(sizes[0]).toBeCloseTo(profile!.width, 6);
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

    // Ulkomitat ja origo keskellä lattiatasossa
    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(r.overall.height, 6);
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-r.overall.width / 2, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(r.overall.width / 2, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-r.overall.depth / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(r.overall.depth / 2, 6);
    expect(r.overall.height).toBe(SH + BH);

    // Jalat seisovat lattialla
    for (const id of ['front-leg', 'rear-leg'])
      for (const b of part(r, id).placements) expect(range(b, 'y')[0]).toBeCloseTo(0, 6);

    // Istuin: yläpinta = istuinkorkeus, rimat jalkojen välissä (istuinleveys), syvyys = istuinsyvyys
    const seat = part(r, 'seat-slat').placements;
    for (const b of seat) {
      expect(range(b, 'y')[1]).toBeCloseTo(SH, 6);
      expect(range(b, 'x')).toEqual([-SW / 2, SW / 2]);
    }
    const seatZ0 = Math.min(...seat.map((b) => range(b, 'z')[0]));
    const seatZ1 = Math.max(...seat.map((b) => range(b, 'z')[1]));
    expect(seatZ1 - seatZ0).toBeCloseTo(SD, 6);
    // Istuimen takareuna = selkälautojen etupinta
    for (const b of part(r, 'back-slat').placements) expect(range(b, 'z')[1]).toBeCloseTo(seatZ0, 6);
    // Rimojen väli ≥ 6 mm (vesi valuu)
    const sz = [...seat].sort((a, b) => a.z - b.z);
    for (let i = 1; i < sz.length; i++) expect(range(sz[i], 'z')[0] - range(sz[i - 1], 'z')[1]).toBeGreaterThanOrEqual(6 - EPS);
    const bx = [...part(r, 'back-slat').placements].sort((a, b) => a.x - b.x);
    for (let i = 1; i < bx.length; i++) expect(range(bx[i], 'x')[0] - range(bx[i - 1], 'x')[1]).toBeGreaterThanOrEqual(10 - EPS);

    // Selkänoja: yläreuna istuimesta = selkänojan korkeus
    for (const id of ['back-slat', 'back-upright'])
      for (const b of part(r, id).placements) expect(range(b, 'y')[1] - SH).toBeCloseTo(BH, 6);
    for (const b of part(r, 'back-slat').placements) expect(b.sy).toBeGreaterThan(b.sx); // pystyssä

    // Käsinojat jalkojen päällä ja istuimen yläpuolella
    const legs = [...part(r, 'front-leg').placements, ...part(r, 'rear-leg').placements];
    for (const arm of part(r, 'armrest').placements) {
      expect(range(arm, 'y')[1] - SH).toBeCloseTo(ARM_ABOVE_SEAT, 6);
      const own = legs.filter((l) => Math.sign(l.x) === Math.sign(arm.x));
      expect(own.length).toBe(2);
      for (const l of own) {
        expect(faceContact(arm, l)).toBe(true);
        expect(range(l, 'y')[1]).toBeCloseTo(range(arm, 'y')[0], 6);
      }
    }

    // Kehyksen poikkipuut koskettavat molempia sivupuita / pystypuita (ruuvataan läpi)
    const rails = part(r, 'seat-rail').placements;
    for (const b of part(r, 'seat-cross').placements) for (const s of rails) expect(faceContact(b, s)).toBe(true);
    const uprights = part(r, 'back-upright').placements;
    for (const b of part(r, 'back-rail').placements) for (const s of uprights) expect(faceContact(b, s)).toBe(true);
    // Jokainen jalka koskettaa istuinkehyksen sivupuuta ja alatukea
    for (const l of legs) {
      expect(rails.some((s) => faceContact(l, s))).toBe(true);
      expect(part(r, 'stretcher').placements.some((s) => faceContact(l, s))).toBe(true);
    }
    // Pystypuut takajalkoja vasten
    for (const u of uprights) expect(part(r, 'rear-leg').placements.some((l) => faceContact(u, l))).toBe(true);
  });

  it('ruuvit eivät tule läpi', () => {
    // 5×80 48 mm:n puun läpi toiseen 48 mm:n puuhun: 32 mm < 48
    expect(80 - 48).toBeLessThan(48);
    // 4,5×50 istuinriman (28) / selkälaudan (22) läpi 98 / 48 mm puuhun
    expect(50 - 28).toBeLessThan(98);
    expect(50 - 22).toBeLessThan(48);
    // 6×120 sivupuun (48) läpi poikkipuun päähän: 72 mm, poikkipuu ≥ 404 mm pitkä
    const r = build({ seatWidth: 500 });
    expect(120 - 48).toBeLessThan(part(r, 'seat-cross').length);
    // 5×80 käsinojan (22) läpi jalan päähän: 58 mm < jalan pituus
    expect(80 - 22).toBeLessThan(part(r, 'front-leg').length);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), seatWidth: 500, seatDepth: 450 }, { ...defaults(), seatWidth: 700, backHeight: 650 }]) {
      const r = outdoorChairModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      const seatN = part(r, 'seat-slat').quantity;
      const backN = part(r, 'back-slat').quantity;
      expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')?.quantity).toBe(4 * (seatN + backN));
      expect(r.fasteners.find((f) => f.fastenerId === 'screw-6x120')?.quantity).toBe(16);
      expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')?.quantity).toBe(30);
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

  it('vaiheissa on todelliset mitat ja ulkokäyttö mainitaan', () => {
    const r = build({ seatWidth: 600, seatHeight: 400, seatDepth: 520, backHeight: 550 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('640 mm'); // sivupuut
    expect(all).toContain('504 mm'); // poikkipuut 600 − 96
    expect(all).toContain('608 mm'); // jalat
    expect(all).toContain('578 mm'); // selkälaudat
    expect(all).toContain('680 mm'); // käsinojat
    expect(all).toContain('372 mm'); // kehyksen yläpinta 400 − 28
    expect(all).toMatch(/kestopuu/i);
    expect(all).toMatch(/ruostumattom/);
    expect(all).toMatch(/kuumasinkit/);
    expect(r.steps.find((s) => s.id === 'mountBack')!.text).toMatch(/pystysuora/);
    for (const f of r.fasteners.filter((x) => x.fastenerId.startsWith('screw')))
      expect(f.note).toMatch(/Ruostumaton tai kuumasinkitty/);
  });
});
