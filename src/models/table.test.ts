import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { crossbarCount, tableModel, topBoardLayout } from './table';

const EPS = 1e-6;

const defaults = (): ParamValues =>
  Object.fromEntries(tableModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => tableModel.build({ ...defaults(), ...over });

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

/** Päällekkäisyys akselilla (> 0 = leikkaa, 0 = koskettaa, < 0 = erillään). */
const overlap = (a: Box, b: Box, axis: 'x' | 'y' | 'z') => {
  const [a0, a1] = range(a, axis);
  const [b0, b1] = range(b, axis);
  return Math.min(a1, b1) - Math.max(a0, b0);
};

const intersects = (a: Box, b: Box) =>
  (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > EPS);

const touches = (a: Box, b: Box) =>
  (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > -EPS) && !intersects(a, b);

const allBoxes = (r: BuildResult) =>
  r.parts.flatMap((p) => p.placements.map((b, i) => ({ label: `${p.id}#${i}`, b })));

const combos: ParamValues[] = [];
for (const length of [800, 1200, 1600, 2400])
  for (const width of [500, 640, 800, 1000])
    for (const height of [600, 750, 1000])
      for (const overhang of [0, 30, 60])
        for (const shelf of [0, 1]) combos.push({ length, width, height, overhang, shelf });

describe('tableModel', () => {
  it('oletusarvoilla rakentuu järkevästi', () => {
    const r = build();
    expect(r.overall).toEqual({ width: 1600, height: 750, depth: 800 });
    expect(part(r, 'leg').length).toBe(728);
    expect(part(r, 'apron-long').length).toBe(1540);
    expect(part(r, 'apron-short').length).toBe(740 - 96);
    expect(part(r, 'top-board').length).toBe(1600);
    expect(part(r, 'crossbar').quantity).toBe(1);
  });

  it('mitat skaalautuvat parametreista', () => {
    const r = build({ length: 2000, width: 900, height: 900, overhang: 50 });
    expect(part(r, 'leg').length).toBe(900 - 22);
    expect(part(r, 'apron-long').length).toBe(2000 - 100);
    expect(part(r, 'apron-short').length).toBe(900 - 100 - 96);
    expect(part(r, 'top-board').length).toBe(2000);
    const r2 = build({ length: 2010 });
    expect(part(r2, 'apron-long').length - part(build({ length: 2000 }), 'apron-long').length).toBe(10);
  });

  it('kansilautojen määrä ja leveys vastaavat leveyttä', () => {
    for (let width = 500; width <= 1000; width += 10) {
      const { count, edgeWidth, gap } = topBoardLayout(width);
      expect(count * 120 + (count - 1) * 5).toBeGreaterThanOrEqual(width);
      expect(edgeWidth).toBeGreaterThanOrEqual(55);
      expect(edgeWidth).toBeLessThanOrEqual(120);
      expect(gap).toBeGreaterThanOrEqual(5 - EPS);
      expect(gap).toBeLessThan(7);
      expect(2 * edgeWidth + (count - 2) * 120 + (count - 1) * gap).toBeCloseTo(width, 6);
    }
    expect(topBoardLayout(800).count).toBe(7);
  });

  it('reunalaudalla on aina ≥ 40 mm tukea ja lautojen väli ≤ 10 mm (kaikki leveys × ylitys)', () => {
    for (let width = 500; width <= 1000; width += 10) {
      for (let overhang = 0; overhang <= 60; overhang += 5) {
        const label = `leveys ${width}, ylitys ${overhang}`;
        const layout = topBoardLayout(width, overhang);
        expect(layout.edgeWidth - layout.overhang, label).toBeGreaterThanOrEqual(40);
        expect(layout.gap, label).toBeGreaterThanOrEqual(5 - EPS);
        expect(layout.gap, label).toBeLessThanOrEqual(10 + EPS);
        expect(layout.overhang, label).toBeLessThanOrEqual(overhang);
        expect(layout.overhangLimited, label).toBe(layout.overhang < overhang);

        // Sama tarkistettuna 3D-geometriasta: reunalaudan ja pitkän sivupuun päällekkäisyys
        const r = build({ width, overhang });
        const boards = [
          ...part(r, 'top-board').placements,
          ...(r.parts.some((p) => p.id === 'top-edge') ? part(r, 'top-edge').placements : []),
        ].sort((a, b) => a.z - b.z);
        expect(boards.length, label).toBe(layout.count);
        const aprons = [...part(r, 'apron-long').placements].sort((a, b) => a.z - b.z);
        expect(overlap(boards[0], aprons[0], 'z'), label).toBeGreaterThanOrEqual(40 - EPS);
        expect(overlap(boards[boards.length - 1], aprons[1], 'z'), label).toBeGreaterThanOrEqual(40 - EPS);
        for (let i = 1; i < boards.length; i++) {
          const gap = range(boards[i], 'z')[0] - range(boards[i - 1], 'z')[1];
          expect(gap, label).toBeLessThanOrEqual(10 + EPS);
          expect(gap, label).toBeGreaterThanOrEqual(5 - EPS);
        }

        // Rajattu ylitys kerrotaan kansivaiheessa
        const topText = r.steps.find((s) => s.id === 'top')!.text;
        expect(topText.includes('ylitys on rajattu'), label).toBe(layout.overhangLimited);
        expect(r.overall).toEqual({ width: 1600, height: 750, depth: width });
      }
    }
  });

  it('esimerkkitapaukset: leveys 500 / ylitys 60 ja leveys 520 / ylitys 60', () => {
    // 500: yksi lauta vähemmän (4 kokonaista lautaa, väli ≈ 6,7 mm)
    const a = topBoardLayout(500, 60);
    expect(a).toMatchObject({ count: 4, edgeWidth: 120, overhang: 60, overhangLimited: false });
    // 520: neljällä laudalla väli olisi 13,3 mm → pidetään 5 lautaa ja rajataan ylitys 30 mm:iin
    const b = topBoardLayout(520, 60);
    expect(b).toMatchObject({ count: 5, edgeWidth: 70, overhang: 30, overhangLimited: true });
    const text = build({ width: 520, overhang: 60 }).steps.find((s) => s.id === 'top')!.text;
    expect(text).toContain('rajattu 30 mm:iin');
  });

  it('jalkavaiheen teksti vastaa 3D-mallin jalan asentoa', () => {
    const r = build();
    const text = r.steps.find((s) => s.id === 'legs')!.text;
    expect(text).not.toMatch(/98 mm leveä kylki on pitkää sivupuuta vasten/);
    expect(text).toContain('98 mm leveä kylki on päätypuuta vasten');
    expect(text).toContain('48 mm syrjä pitkää sivupuuta vasten');
    // 3D: jalka 48 mm X-suunnassa (päätypuuta vasten) ja 98 mm Z-suunnassa (pitkää sivupuuta vasten)
    const leg = part(r, 'leg').placements[0];
    expect(leg.sx).toBe(48);
    expect(leg.sz).toBe(98);
    // Ruuvit eivät tule läpi: 6×120 sivupuun (48) läpi jalan 98 mm suuntaan, 5×80 päätypuun läpi 48 mm suuntaan
    expect(120 - 48).toBeLessThan(leg.sz);
    expect(80 - 48).toBeLessThan(leg.sx);
    const long = part(r, 'apron-long').placements.find((b) => touches(b, leg))!;
    const short = part(r, 'apron-short').placements.find((b) => touches(b, leg))!;
    expect(overlap(long, leg, 'x')).toBeCloseTo(48, 6); // kapea syrjä sivupuuta vasten
    expect(overlap(short, leg, 'z')).toBeCloseTo(98, 6); // leveä kylki päätypuuta vasten
  });

  it('välijuoksut pitävät kansilautojen tukivälin ≤ 800 mm', () => {
    expect(crossbarCount(680)).toBe(0);
    expect(crossbarCount(848)).toBe(0);
    expect(crossbarCount(849)).toBe(1);
    expect(crossbarCount(2400)).toBe(2);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = tableModel.build(values);
    const boxes = allBoxes(r);

    // placements.length === quantity, pituudet ≤ 6000 ja > 0, profiilit olemassa
    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
      expect(PROFILES.some((pr) => pr.id === p.profileId)).toBe(true);
      // Laatikon jokin sivu = sahauspituus
      for (const b of p.placements)
        expect([b.sx, b.sy, b.sz].some((s) => Math.abs(s - p.length) < EPS)).toBe(true);
    }

    // Ei leikkauksia
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(intersects(boxes[i].b, boxes[j].b), `${boxes[i].label} × ${boxes[j].label}`).toBe(false);

    // Kaikki osat yhdessä kosketuksissa toisiinsa (yksi yhtenäinen rakenne)
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const i = queue.pop()!;
      boxes.forEach((o, j) => {
        if (!seen.has(j) && touches(boxes[i].b, o.b)) {
          seen.add(j);
          queue.push(j);
        }
      });
    }
    expect(seen.size).toBe(boxes.length);

    // Kokonaismitat
    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(values.height, 6);
    expect(Math.max(...xs.map((x) => x[1])) - Math.min(...xs.map((x) => x[0]))).toBeCloseTo(values.length, 6);
    expect(Math.max(...zs.map((z) => z[1])) - Math.min(...zs.map((z) => z[0]))).toBeCloseTo(values.width, 6);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.width });

    // Jalat seisovat lattialla
    for (const b of part(r, 'leg').placements) expect(range(b, 'y')[0]).toBeCloseTo(0, 6);

    // Hylly vain pyydettäessä
    expect(r.parts.some((p) => p.id === 'shelf-board')).toBe(values.shelf === 1);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), shelf: 1, length: 2400 }]) {
      const r = tableModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId)).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      for (const t of r.toolIds) expect(toolIds.has(t)).toBe(true);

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

  it('vaiheissa on todelliset mitat', () => {
    const r = build({ length: 1800, height: 720 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('698 mm'); // jalka 720 − 22
    // Tuhaterotin on suomeksi sitova välilyönti (Intl fi-FI).
    expect(all).toContain('1 800 mm');
    expect(all).toContain('1 740 mm'); // pitkä sivupuu
  });

  it('ruuvimäärät skaalautuvat', () => {
    const screws = (r: BuildResult, id: string) => r.fasteners.find((f) => f.fastenerId === id)?.quantity ?? 0;
    const a = build({ length: 800 });
    const b = build({ length: 2400 });
    expect(screws(b, 'screw-4.5x50')).toBeGreaterThan(screws(a, 'screw-4.5x50'));
    expect(screws(build({ shelf: 1 }), 'screw-5x80')).toBe(screws(build({ shelf: 0 }), 'screw-5x80') + 8);
  });
});
