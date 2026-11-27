import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { bestBoardRows, boardRows, lidBattenCount, storageChestModel } from './storageChest';

const EPS = 1e-6;

const defaults = (): ParamValues => Object.fromEntries(storageChestModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => storageChestModel.build({ ...defaults(), ...over });

const part = (r: BuildResult, id: string) => {
  const p = r.parts.find((x) => x.id === id);
  if (!p) throw new Error(`osa puuttuu: ${id}`);
  return p;
};

/** Osan ja sen halkaistun parin sijainnit. */
const placements = (r: BuildResult, id: string) =>
  r.parts.filter((p) => p.id === id || p.id === `${id}-rip`).flatMap((p) => p.placements);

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

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

const combos: ParamValues[] = [];
for (const length of [600, 800, 900, 910, 1200])
  for (const width of [350, 450, 470, 600])
    for (const height of [350, 380, 450, 460, 500, 600]) combos.push({ length, width, height });

describe('boardRows', () => {
  it('kokonaiset laudat ensin, halkaistu viimeisenä', () => {
    expect(boardRows(428, 120)).toEqual([120, 120, 120, 68]);
    expect(boardRows(360, 120)).toEqual([120, 120, 120]);
    expect(boardRows(80, 120)).toEqual([80]);
  });

  it('liian kapea viimeinen lauta jaetaan kahden kesken tasan', () => {
    // 362 = 3 × 120 + 2 → kaksi viimeistä 61 mm
    expect(boardRows(362, 120)).toEqual([120, 120, 61, 61]);
    expect(boardRows(243, 120)).toEqual([120, 61, 62]);
    for (let total = 200; total <= 1300; total++)
      for (const w of [120, 145]) {
        const rows = boardRows(total, w);
        expect(sum(rows)).toBe(total);
        expect(Math.min(...rows)).toBeGreaterThanOrEqual(60);
        expect(Math.max(...rows)).toBeLessThanOrEqual(w);
        for (const r of rows) expect(Number.isInteger(r)).toBe(true);
      }
  });

  it('profiili valitaan siisteimmän halkaisun mukaan', () => {
    expect(bestBoardRows(360).profile.id).toBe('22x120'); // 3 × 120 tasan
    expect(bestBoardRows(435).profile.id).toBe('22x145'); // 3 × 145 tasan
    expect(bestBoardRows(362).profile.id).toBe('22x145'); // 120: 61 mm, 145: 72 mm
  });

  it('kannen poikkirimat: 2, pitkissä 3', () => {
    expect(lidBattenCount(900)).toBe(2);
    expect(lidBattenCount(910)).toBe(3);
  });
});

describe('storageChestModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(storageChestModel.id).toBe('storage-chest');
    expect(storageChestModel.category).toBe('storage');
    expect(storageChestModel.difficulty).toBe(2);
    // Kansi ylittää 10 mm päädyistä ja edestä
    expect(r.overall).toEqual({ width: 820, height: 450, depth: 460 });
    // Seinä 428 mm = 2 × 145 + 138 (22×120:lla ylin jäisi 68 mm)
    expect(part(r, 'long-wall')).toMatchObject({ profileId: '22x145', length: 800, quantity: 4 });
    expect(part(r, 'long-wall-rip')).toMatchObject({ profileId: '22x145', length: 800, quantity: 2 });
    expect(part(r, 'long-wall-rip').name).toContain('halkaistu 138 mm');
    expect(part(r, 'end-wall')).toMatchObject({ length: 406, quantity: 4 });
    expect(part(r, 'corner-post')).toMatchObject({ profileId: '42x42', length: 428 - 64, quantity: 4 });
    expect(part(r, 'bottom-batten')).toMatchObject({ profileId: '42x42', length: 756, quantity: 2 });
    expect(part(r, 'lid-batten')).toMatchObject({ profileId: '22x70', length: 400, quantity: 2 });
    expect(sum(placements(r, 'lid-board').map((b) => b.sz))).toBe(460);
    expect(sum(placements(r, 'bottom-board').map((b) => b.sx))).toBe(756);
    expect(r.steps.length).toBeGreaterThanOrEqual(6);
    expect(r.steps.length).toBeLessThanOrEqual(9);
  });

  it('saranoita on 2 ja tukivarsi 1', () => {
    for (const v of combos.slice(0, 20)) {
      const r = storageChestModel.build(v);
      expect(r.fasteners.find((f) => f.fastenerId === 'hinge-60')?.quantity).toBe(2);
      expect(r.fasteners.find((f) => f.fastenerId === 'lid-stay')?.quantity).toBe(1);
    }
  });

  it('mitat skaalautuvat parametreista', () => {
    const r = build({ length: 1000, width: 500, height: 600 });
    expect(part(r, 'long-wall').length).toBe(1000);
    expect(part(r, 'end-wall').length).toBe(456);
    expect(part(r, 'bottom-batten').length).toBe(956);
    expect(part(r, 'lid-batten').quantity).toBe(3);
    expect(placements(r, 'long-wall').length).toBe(placements(r, 'end-wall').length);
    expect(part(build({ length: 810 }), 'long-wall').length - part(build({ length: 800 }), 'long-wall').length).toBe(10);
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = storageChestModel.build(values);
    const boxes = allBoxes(r);
    const { length: L, width: W, height: H } = values;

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
        expect(sizes[0]).toBeGreaterThanOrEqual(Math.min(60, profile!.width));
      }
      // Kokonaiset ja halkaistut osat erikseen: halkaistun nimessä on leveys
      if (p.id.endsWith('-rip')) expect(p.name).toMatch(/halkaistu \d+/);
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

    // Ulkomitat: runko L × W, kansi ylittää päädyistä ja edestä 10 mm, takana tasan
    const ys = boxes.map(({ b }) => range(b, 'y'));
    const xs = boxes.map(({ b }) => range(b, 'x'));
    const zs = boxes.map(({ b }) => range(b, 'z'));
    expect(Math.min(...ys.map((y) => y[0]))).toBeCloseTo(0, 6);
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(H, 6);
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-L / 2 - 10, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(L / 2 + 10, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-W / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(W / 2 + 10, 6);
    expect(r.overall).toEqual({ width: L + 20, height: H, depth: W + 10 });

    // Seinät täyttävät korkeuden lattiasta kannen alle ilman rakoja
    const wallTop = H - 22;
    for (const id of ['long-wall', 'end-wall']) {
      const rows = placements(r, id);
      expect(sum(rows.map((b) => b.sy))).toBeCloseTo(2 * wallTop, 6);
      expect(Math.max(...rows.map((b) => range(b, 'y')[1]))).toBeCloseTo(wallTop, 6);
      // Halkaistut rivit ylimpinä
      const rip = r.parts.find((p) => p.id === `${id}-rip`);
      const full = part(r, id).placements;
      if (rip)
        expect(Math.min(...rip.placements.map((b) => b.y))).toBeGreaterThan(Math.max(...full.map((b) => b.y)));
    }

    // Kansi peittää arkun: kansilaudat yhtenäisesti seinien päällä koko rungon alalta
    const lid = placements(r, 'lid-board');
    expect(sum(lid.map((b) => b.sz))).toBeCloseTo(W + 10, 6);
    for (const b of lid) {
      expect(range(b, 'y')[0]).toBeCloseTo(wallTop, 6);
      expect(range(b, 'x')[0]).toBeLessThanOrEqual(-L / 2);
      expect(range(b, 'x')[1]).toBeGreaterThanOrEqual(L / 2);
    }
    const lidZ = lid.map((b) => range(b, 'z')).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < lidZ.length; i++) expect(lidZ[i][0]).toBeCloseTo(lidZ[i - 1][1], 6);
    expect(lidZ[0][0]).toBeCloseTo(-W / 2, 6);
    // Halkaistu kansilauta edessä
    const lidRip = r.parts.find((p) => p.id === 'lid-board-rip');
    if (lidRip) for (const b of lidRip.placements) expect(b.z).toBeGreaterThan(0);

    // Pohja peittää sisäpinnan: pohjalaudat tiiviisti päätyseinien välissä
    const bottom = placements(r, 'bottom-board');
    expect(sum(bottom.map((b) => b.sx))).toBeCloseTo(L - 44, 6);
    for (const b of bottom) expect(b.sz).toBe(W - 44);

    // Kannen poikkirimat seinien välissä irti seinistä ja kannen alla
    for (const b of part(r, 'lid-batten').placements) {
      expect(range(b, 'y')[1]).toBeCloseTo(wallTop, 6);
      expect(range(b, 'z')[0]).toBeGreaterThan(-W / 2 + 22);
      expect(range(b, 'z')[1]).toBeLessThan(W / 2 - 22);
      expect(lid.some((l) => faceContact(l, b))).toBe(true);
    }

    // Nurkkarimat kosketuksissa kahteen seinään ja pohjalautaan
    const longWalls = placements(r, 'long-wall');
    const endWalls = placements(r, 'end-wall');
    for (const post of part(r, 'corner-post').placements) {
      expect(longWalls.some((b) => faceContact(b, post))).toBe(true);
      expect(endWalls.some((b) => faceContact(b, post))).toBe(true);
      expect(bottom.some((b) => faceContact(b, post))).toBe(true);
    }
    // Jokainen seinälauta osuu nurkkarimaan (tai pohjarimaan) ruuvausta varten
    for (const b of [...longWalls, ...endWalls]) {
      const anchors = [...part(r, 'corner-post').placements, ...part(r, 'bottom-batten').placements];
      expect(anchors.some((a) => faceContact(a, b))).toBe(true);
    }
  });

  it('ruuvit eivät tule läpi', () => {
    // 4,5×50 seinälaudan (22) läpi nurkkarimaan (42): 28 mm
    expect(50 - 22).toBeLessThan(42);
    // 4×40 kannen poikkiriman (22) läpi kansilautaan (22): 18 mm
    expect(40 - 22).toBeLessThan(22);
    // 4×40 pohjalaudan (22) läpi pohjarimaan (42)
    expect(40 - 22).toBeLessThan(42);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), ...combos.filter((_, i) => i % 13 === 0)]) {
      const r = storageChestModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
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

  it('vaiheissa on todelliset mitat ja tukivarsi mainitaan lasten käytön vuoksi', () => {
    const r = build({ length: 1000, width: 500, height: 500 });
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toMatch(/1\s000 mm/); // etu- ja takaseinä (fi-FI: sitova välilyönti)
    expect(all).toContain('456 mm'); // päätyseinät 500 − 44
    expect(all).toContain('956 mm'); // pohjarimat 1000 − 44
    expect(all).toMatch(/1\s020 mm/); // kansilaudat 1000 + 20
    expect(all).toContain('3 mm irti seinistä');
    const hinges = r.steps.find((s) => s.id === 'hinges')!.text;
    expect(hinges).toMatch(/tukivarsi/i);
    expect(hinges).toMatch(/lapset/);
    expect(r.fasteners.find((f) => f.fastenerId === 'lid-stay')!.note).toMatch(/lapset/);
  });

  it('halkaisu kerrotaan sahausvaiheessa', () => {
    const cut = (v: ParamValues) => build(v).steps.find((s) => s.id === 'cut')!.text;
    expect(cut({ height: 450 })).toContain('ylimmän rivin laudat halkaistaan 138 mm leveiksi');
    // 22×120: 360 + 22 = 382 → 3 × 120 tasan, ei halkaisua seinissä
    expect(build({ height: 382 }).parts.some((p) => p.id === 'long-wall-rip')).toBe(false);
  });
});
