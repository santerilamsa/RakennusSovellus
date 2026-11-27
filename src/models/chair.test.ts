import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { chairModel, rearBoardProfileFor, seatLayout } from './chair';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(chairModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => chairModel.build({ ...defaults(), ...over });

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
for (const seatHeight of [400, 450, 480])
  for (const seatWidth of [380, 420, 500])
    for (const seatDepth of [380, 420, 437, 460])
      for (const backHeight of [300, 330, 340, 450]) combos.push({ seatHeight, seatWidth, seatDepth, backHeight });

describe('chairModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(chairModel.id).toBe('chair');
    expect(chairModel.category).toBe('furniture');
    expect(chairModel.difficulty).toBe(2);
    expect(r.overall).toEqual({ width: 420, height: 830, depth: 420 });
    expect(part(r, 'back-leg')).toMatchObject({ profileId: '42x42', length: 830, quantity: 2 });
    expect(part(r, 'front-leg')).toMatchObject({ profileId: '42x42', length: 428, quantity: 2 });
    expect(part(r, 'side-apron')).toMatchObject({ profileId: '22x95', length: 336, quantity: 2 });
    expect(part(r, 'cross-apron')).toMatchObject({ profileId: '22x95', length: 336, quantity: 2 });
    expect(part(r, 'side-stretcher')).toMatchObject({ profileId: '22x70', length: 336, quantity: 2 });
    expect(part(r, 'back-stretcher')).toMatchObject({ profileId: '22x70', length: 336, quantity: 1 });
    expect(part(r, 'back-slat')).toMatchObject({ profileId: '22x95', length: 336, quantity: 2 });
    expect(part(r, 'seat-board')).toMatchObject({ profileId: '22x95', length: 420, quantity: 3 });
    // 420 − 42 = 378 = 3 × (95 + 5) + 78
    expect(part(r, 'seat-board-rear')).toMatchObject({ profileId: '22x95', length: 420, quantity: 1 });
    expect(part(r, 'seat-board-rear').placements[0].sz).toBe(78);
    expect(part(r, 'seat-board-rear').name).toBe('Istuimen takalauta (halkaistu 78 mm leveäksi)');
    expect(r.steps.length).toBe(7);
  });

  it('istuinlautojen jako ja takalaudan profiili', () => {
    expect(seatLayout(338)).toEqual({ fullBoards: 3, rearWidth: 38 });
    expect(seatLayout(395)).toEqual({ fullBoards: 3, rearWidth: 95 });
    expect(seatLayout(418)).toEqual({ fullBoards: 3, rearWidth: 118 });
    expect(rearBoardProfileFor(95).id).toBe('22x95');
    expect(rearBoardProfileFor(96).id).toBe('22x120');
    expect(part(build({ seatDepth: 437 }), 'seat-board-rear').name).toBe('Istuimen takalauta');
    expect(part(build({ seatDepth: 460 }), 'seat-board-rear')).toMatchObject({ profileId: '22x120' });
  });

  it('mitat seuraavat parametreja', () => {
    const r = build({ seatHeight: 470, seatWidth: 480, seatDepth: 440, backHeight: 420 });
    expect(r.overall).toEqual({ width: 480, height: 890, depth: 440 });
    expect(part(r, 'back-leg').length).toBe(890);
    expect(part(r, 'front-leg').length).toBe(448);
    expect(part(r, 'cross-apron').length).toBe(396);
    expect(part(r, 'back-slat').length).toBe(396);
    expect(part(r, 'side-apron').length).toBe(356);
    expect(part(r, 'seat-board').length).toBe(480);
    // Istuimen yläpinta = istuinkorkeus
    for (const b of [...part(r, 'seat-board').placements, ...part(r, 'seat-board-rear').placements])
      expect(range(b, 'y')[1]).toBeCloseTo(470, 6);
    // Leveys ja syvyys kasvavat millin tarkasti
    expect(part(build({ seatWidth: 430 }), 'cross-apron').length - part(build({ seatWidth: 420 }), 'cross-apron').length).toBe(10);
    expect(part(build({ seatDepth: 430 }), 'side-apron').length - part(build({ seatDepth: 420 }), 'side-apron').length).toBe(10);
    // Selkälautojen määrä riippuu selkänojan korkeudesta
    expect(part(build({ backHeight: 330 }), 'back-slat').quantity).toBe(1);
    expect(part(build({ backHeight: 340 }), 'back-slat').quantity).toBe(2);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = chairModel.build(values);
    const boxes = allBoxes(r);
    const H = values.seatHeight + values.backHeight;

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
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
        expect(sizes[0]).toBeGreaterThanOrEqual(30);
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
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-values.seatWidth / 2, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(values.seatWidth / 2, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-values.seatDepth / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(values.seatDepth / 2, 6);
    expect(r.overall).toEqual({ width: values.seatWidth, height: H, depth: values.seatDepth });

    // Kaikki jalat seisovat lattialla; takajalat selkänojan yläreunaan, etujalat istuimen alle
    const backLegs = part(r, 'back-leg').placements;
    const frontLegs = part(r, 'front-leg').placements;
    for (const b of [...backLegs, ...frontLegs]) expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
    for (const b of backLegs) expect(range(b, 'y')[1]).toBeCloseTo(H, 6);
    const seatBoards = [...part(r, 'seat-board').placements, ...part(r, 'seat-board-rear').placements];
    for (const b of frontLegs) {
      expect(range(b, 'y')[1]).toBeCloseTo(values.seatHeight - 22, 6);
      expect(seatBoards.some((s) => faceContact(s, b))).toBe(true);
    }

    // Istuin: yläpinta istuinkorkeudella, laudat koko leveydeltä, raot pieniä
    for (const s of seatBoards) {
      expect(range(s, 'y')[1]).toBeCloseTo(values.seatHeight, 6);
      expect(s.sx).toBe(values.seatWidth);
    }
    const sorted = [...seatBoards].sort((a, b) => a.z - b.z);
    expect(range(sorted[0], 'z')[0]).toBeCloseTo(range(backLegs[0], 'z')[1], 6);
    expect(range(sorted[sorted.length - 1], 'z')[1]).toBeCloseTo(values.seatDepth / 2, 6);
    for (let i = 1; i < sorted.length; i++) {
      const gap = range(sorted[i], 'z')[0] - range(sorted[i - 1], 'z')[1];
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThanOrEqual(10);
    }

    // Rungot ja välirimat kiinni kahdessa jalassa (ruuvit jalan läpi päihin)
    const legs = [...backLegs, ...frontLegs];
    for (const id of ['side-apron', 'cross-apron', 'side-stretcher', 'back-stretcher', 'back-slat'])
      for (const b of part(r, id).placements)
        expect(legs.filter((l) => faceContact(b, l)).length, id).toBe(2);
    // Selkälaudat takajalkojen välissä, istuimen yläpuolella, ylin yläpään tasalla
    const slats = part(r, 'back-slat').placements;
    for (const b of slats) {
      expect(backLegs.filter((l) => faceContact(b, l)).length).toBe(2);
      expect(range(b, 'y')[0]).toBeGreaterThan(values.seatHeight + 100);
    }
    expect(Math.max(...slats.map((b) => range(b, 'y')[1]))).toBeCloseTo(H, 6);
    if (slats.length === 2) {
      const [lo, hi] = [...slats].sort((a, b) => a.y - b.y);
      expect(range(hi, 'y')[0] - range(lo, 'y')[1]).toBeGreaterThanOrEqual(30);
    }
    // Alavälirimat runkojen alapuolella eri korkeuksilla
    const apronBottom = range(part(r, 'side-apron').placements[0], 'y')[0];
    const sideStr = part(r, 'side-stretcher').placements[0];
    const backStr = part(r, 'back-stretcher').placements[0];
    expect(range(backStr, 'y')[1]).toBeLessThan(apronBottom);
    expect(overlap(sideStr, backStr, 'y')).toBeLessThan(0);
  });

  it('ruuvit eivät tule läpi', () => {
    const r = build({ seatWidth: 380, seatDepth: 380 });
    const leg = part(r, 'back-leg').placements[0].sx;
    // 5×80 jalan (42) läpi osan päähän: 38 mm, lyhyinkin osa paljon pidempi
    const shortest = Math.min(...['side-apron', 'cross-apron', 'side-stretcher', 'back-stretcher', 'back-slat'].map((id) => part(r, id).length));
    expect(80 - leg).toBeGreaterThan(20);
    expect(80 - leg).toBeLessThan(shortest);
    // 4,5×50 istuinlaudan (22) läpi rungon syrjään (95) tai etujalan päähän: 28 mm
    expect(50 - 22).toBeLessThan(part(r, 'side-apron').placements[0].sy);
    expect(50 - 22).toBeLessThan(part(r, 'front-leg').length);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), backHeight: 300, seatDepth: 380 }, { ...defaults(), seatDepth: 460 }]) {
      const r = chairModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      expect(r.fasteners.some((f) => f.fastenerId === 'glue-wood')).toBe(true);
      for (const t of r.toolIds) expect(toolIds.has(t), t).toBe(true);

      expect(r.steps.length).toBeGreaterThanOrEqual(6);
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

  it('ruuvimäärät vastaavat liitoksia', () => {
    const r = build();
    // 4 runkoa + 3 välirimaa + 2 selkälautaa, 2 päätä × 2 ruuvia
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-5x80')!.quantity).toBe((4 + 3 + 2) * 4);
    // 3 täysleveää lautaa × 4 + eturunko 2 + takalauta 2 × 2
    expect(r.fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(18);
    // Kapea takalauta (38 mm): 1 ruuvi / pää
    expect(build({ seatDepth: 380 }).fasteners.find((f) => f.fastenerId === 'screw-4.5x50')!.quantity).toBe(16);
    expect(build({ backHeight: 300 }).fasteners.find((f) => f.fastenerId === 'screw-5x80')!.quantity).toBe(32);
  });

  it('vaiheissa on todelliset mitat', () => {
    const r = build({ seatHeight: 460, seatWidth: 450, seatDepth: 420, backHeight: 400 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('860 mm'); // takajalat 460 + 400
    expect(all).toContain('438 mm'); // etujalat 460 − 22
    expect(all).toContain('366 mm'); // etu- ja takarunko 450 − 84
    expect(all).toContain('336 mm'); // sivurungot 420 − 84
    expect(all).toContain('halkaise se 78 mm leveäksi');
    expect(all).toContain('5 mm raoin');
    expect(r.steps.find((s) => s.id === 'back')!.text).toContain('2 selkälautaa');
  });
});
