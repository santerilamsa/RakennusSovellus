import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { coffeeTableModel, crossbarCount, legSizeFor, topBoardLayout } from './coffeeTable';

const EPS = 1e-6;

const defaults = (): ParamValues =>
  Object.fromEntries(coffeeTableModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => coffeeTableModel.build({ ...defaults(), ...over });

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

const intersects = (a: Box, b: Box) => (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > EPS);

const touches = (a: Box, b: Box) =>
  (['x', 'y', 'z'] as const).every((ax) => overlap(a, b, ax) > -EPS) && !intersects(a, b);

const allBoxes = (r: BuildResult) =>
  r.parts.flatMap((p) => p.placements.map((b, i) => ({ label: `${p.id}#${i}`, b })));

const topBoards = (r: BuildResult) =>
  [
    ...part(r, 'top-board').placements,
    ...(r.parts.some((p) => p.id === 'top-edge') ? part(r, 'top-edge').placements : []),
  ].sort((a, b) => a.z - b.z);

const combos: ParamValues[] = [];
for (const length of [700, 1000, 1010, 1400])
  for (const width of [400, 550, 610, 800])
    for (const height of [350, 420, 500])
      for (const shelf of [0, 1]) combos.push({ length, width, height, shelf });

describe('coffeeTableModel', () => {
  it('perustiedot ja oletusarvot', () => {
    expect(coffeeTableModel.id).toBe('coffee-table');
    expect(coffeeTableModel.category).toBe('furniture');
    expect(coffeeTableModel.difficulty).toBe(1);
    expect(defaults()).toEqual({ length: 1000, width: 550, height: 420, shelf: 1 });
  });

  it('oletusarvoilla rakentuu järkevästi', () => {
    const r = build();
    expect(r.overall).toEqual({ width: 1000, height: 420, depth: 550 });
    expect(part(r, 'leg').length).toBe(398);
    expect(part(r, 'leg').profileId).toBe('42x42');
    expect(part(r, 'apron-long').length).toBe(960);
    expect(part(r, 'apron-end').length).toBe(510 - 44);
    expect(part(r, 'top-board').length).toBe(1000);
    expect(part(r, 'crossbar').quantity).toBe(1); // runko 960 mm > 800 mm tukiväli
    expect(part(r, 'shelf-rail').quantity).toBe(2);
    expect(part(r, 'shelf-slat').profileId).toBe('22x95');
  });

  it('ei käytä puupöydän 48×98-runkoa', () => {
    for (const values of combos) {
      const r = coffeeTableModel.build(values);
      expect(r.parts.some((p) => p.profileId === '48x98')).toBe(false);
      expect(part(r, 'apron-long').profileId).toBe('22x95');
      expect(part(r, 'apron-end').profileId).toBe('22x95');
    }
  });

  it('mitat skaalautuvat parametreista', () => {
    const r = build({ length: 1300, width: 700, height: 480 });
    expect(part(r, 'leg').length).toBe(480 - 22);
    expect(part(r, 'leg').profileId).toBe('48x48');
    expect(part(r, 'apron-long').length).toBe(1300 - 40);
    expect(part(r, 'apron-end').length).toBe(700 - 40 - 44);
    expect(part(r, 'top-board').length).toBe(1300);
    const a = part(build({ length: 1200 }), 'apron-long').length;
    const b = part(build({ length: 1210 }), 'apron-long').length;
    expect(b - a).toBe(10);
  });

  it('jalan profiili kasvaa isoissa pöydissä', () => {
    expect(legSizeFor(1000, 600)).toBe(42);
    expect(legSizeFor(1010, 550)).toBe(48);
    expect(legSizeFor(900, 610)).toBe(48);
  });

  it('kansilautojen jako on siisti ja reunalaudalla on aina tuki (kaikki leveydet)', () => {
    for (let width = 400; width <= 800; width += 1) {
      const t = topBoardLayout(width);
      const label = `leveys ${width}`;
      expect([120, 145], label).toContain(t.boardWidth);
      expect(t.gap, label).toBeGreaterThanOrEqual(5 - EPS);
      expect(t.gap, label).toBeLessThanOrEqual(10 + EPS);
      // Reunalauta vähintään puolet laudasta (ei kapeita suikaleita) ja ≥ 20 + 40 mm
      expect(t.edgeWidth, label).toBeGreaterThanOrEqual(t.boardWidth / 2);
      expect(t.edgeWidth, label).toBeGreaterThanOrEqual(60);
      expect(t.edgeWidth, label).toBeLessThanOrEqual(t.boardWidth);
      expect(t.ripped, label).toBe(t.edgeWidth < t.boardWidth);
      expect(2 * t.edgeWidth + (t.count - 2) * t.boardWidth + (t.count - 1) * t.gap, label).toBeCloseTo(width, 6);
    }
    // Kokonaiset laudat, kun ne sopivat: 4 × 145 + 3 × 6,67 = 600
    expect(topBoardLayout(600)).toMatchObject({ boardWidth: 145, count: 4, ripped: false });
    // 5 × 120 + 4 × 5 = 620
    expect(topBoardLayout(620)).toMatchObject({ boardWidth: 120, count: 5, ripped: false, gap: 5 });
    // Oletus 550: 145-laudat, reunat 122 mm
    expect(topBoardLayout(550)).toMatchObject({ boardWidth: 145, count: 4, edgeWidth: 122, ripped: true });
  });

  it('3D: reunalauta peittää sivulaudan ja kannen välit vastaavat jakoa', () => {
    for (let width = 400; width <= 800; width += 10) {
      const label = `leveys ${width}`;
      const r = build({ width });
      const t = topBoardLayout(width);
      const boards = topBoards(r);
      expect(boards.length, label).toBe(t.count);
      for (const b of boards) expect(PROFILES.find((p) => p.id === t.profileId)!.width).toBeGreaterThanOrEqual(b.sz);
      const aprons = [...part(r, 'apron-long').placements].sort((a, b) => a.z - b.z);
      // Koko 22 mm sivulauta reunalaudan alla, ja reunalautaa ≥ 40 mm rungon ulkopinnan sisäpuolella
      expect(overlap(boards[0], aprons[0], 'z'), label).toBeCloseTo(22, 6);
      expect(overlap(boards[boards.length - 1], aprons[1], 'z'), label).toBeCloseTo(22, 6);
      expect(range(boards[0], 'z')[1] - range(aprons[0], 'z')[0], label).toBeGreaterThanOrEqual(40 - EPS);
      for (let i = 1; i < boards.length; i++) {
        const gap = range(boards[i], 'z')[0] - range(boards[i - 1], 'z')[1];
        expect(gap, label).toBeGreaterThanOrEqual(5 - EPS);
        expect(gap, label).toBeLessThanOrEqual(10 + EPS);
      }
      // Kansilaudat lepäävät päätylautojen päällä
      for (const b of boards) for (const e of part(r, 'apron-end').placements) expect(touches(b, e), label).toBe(true);
    }
  });

  it('välijuoksu pitää tukivälin ≤ 800 mm', () => {
    expect(crossbarCount(660)).toBe(0);
    expect(crossbarCount(822)).toBe(0);
    expect(crossbarCount(823)).toBe(1);
    expect(crossbarCount(1360)).toBe(1);
    expect(part(build({ length: 1400 }), 'crossbar').quantity).toBe(1);
  });

  it('ruuvit eivät tule jalasta läpi', () => {
    for (const values of combos) {
      const leg = part(coffeeTableModel.build(values), 'leg').placements[0];
      // 4,5×50 22 mm laudan läpi → 28 mm jalkaan
      expect(50 - 22).toBeLessThan(leg.sx);
      expect(50 - 22).toBeLessThan(leg.sz);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = coffeeTableModel.build(values);
    const boxes = allBoxes(r);

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
      const profile = PROFILES.find((pr) => pr.id === p.profileId);
      expect(profile).toBeDefined();
      for (const b of p.placements) {
        expect([b.sx, b.sy, b.sz].some((s) => Math.abs(s - p.length) < EPS)).toBe(true);
        // Poikkileikkaus mahtuu profiiliin (halkaistu reunalauta saa olla kapeampi)
        const dims = [b.sx, b.sy, b.sz].sort((a, c) => a - c);
        expect(dims[0]).toBeCloseTo(profile!.thickness, 6);
        expect(dims[1]).toBeLessThanOrEqual(profile!.width + EPS);
      }
    }

    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(intersects(boxes[i].b, boxes[j].b), `${boxes[i].label} × ${boxes[j].label}`).toBe(false);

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

    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(values.height, 6);
    expect(Math.max(...xs.map((x) => x[1])) - Math.min(...xs.map((x) => x[0]))).toBeCloseTo(values.length, 6);
    expect(Math.max(...zs.map((z) => z[1])) - Math.min(...zs.map((z) => z[0]))).toBeCloseTo(values.width, 6);
    expect(r.overall).toEqual({ width: values.length, height: values.height, depth: values.width });

    for (const b of part(r, 'leg').placements) expect(range(b, 'y')[0]).toBeCloseTo(0, 6);

    expect(r.parts.some((p) => p.id === 'shelf-slat')).toBe(values.shelf === 1);
    if (values.shelf === 1) {
      // Alatason yläpinnan ja rungon alareunan väliin jää tilaa lehdille
      const slatTop = range(part(r, 'shelf-slat').placements[0], 'y')[1];
      const apronBottom = range(part(r, 'apron-long').placements[0], 'y')[0];
      expect(apronBottom - slatTop).toBeGreaterThanOrEqual(80);
      for (const s of part(r, 'shelf-slat').placements)
        for (const rail of part(r, 'shelf-rail').placements) expect(touches(s, rail)).toBe(true);
    }
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), shelf: 0, length: 1400 }]) {
      const r = coffeeTableModel.build(values);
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
    expect(build({ shelf: 1 }).steps.map((s) => s.id)).toContain('shelf');
    expect(build({ shelf: 0 }).steps.map((s) => s.id)).not.toContain('shelf');
  });

  it('vaiheissa on todelliset mitat', () => {
    const r = build({ length: 1200, height: 450, width: 600 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain('428 mm'); // jalka 450 − 22
    expect(all).toContain('1 200 mm'); // sitova välilyönti (Intl fi-FI)
    expect(all).toContain('1 160 mm'); // pitkä sivulauta
    expect(all).toContain('48×48');
    expect(all).toContain('22×145');
  });

  it('ruuvimäärät skaalautuvat', () => {
    const screws = (r: BuildResult, id: string) => r.fasteners.find((f) => f.fastenerId === id)?.quantity ?? 0;
    expect(screws(build({ length: 1400 }), 'screw-4.5x50')).toBeGreaterThan(screws(build({ length: 700 }), 'screw-4.5x50'));
    expect(screws(build({ shelf: 1 }), 'screw-4.5x50')).toBe(screws(build({ shelf: 0 }), 'screw-4.5x50') + 8);
    expect(screws(build({ shelf: 0 }), 'screw-4x40')).toBe(0);
    const r = build({ shelf: 1 });
    expect(screws(r, 'screw-4x40')).toBe(part(r, 'shelf-slat').quantity * 4);
  });
});
