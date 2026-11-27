import { describe, expect, it } from 'vitest';
import type { Box, BuildResult, ParamValues } from '../core/types';
import { FASTENERS, PROFILES, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import { formatters } from '../i18n/lang';
import { maxLevels, slatLayout, storageShelfModel } from './storageShelf';

const EPS = 1e-6;
const fiMm = formatters('fi').mm;
const fiNum = formatters('fi').num;

const defaults = (): ParamValues => Object.fromEntries(storageShelfModel.params.map((p) => [p.id, p.default]));

const build = (over: ParamValues = {}): BuildResult => storageShelfModel.build({ ...defaults(), ...over });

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

/** Tasojen alareunat (johteiden alareunat) alhaalta ylös. */
const levelBottoms = (r: BuildResult) =>
  [...new Set(part(r, 'rail').placements.map((b) => range(b, 'y')[0]))].sort((a, b) => a - b);

const combos: ParamValues[] = [];
for (const width of [600, 1200, 1530, 2000])
  for (const height of [1000, 1800, 2000, 2010, 2400])
    for (const depth of [300, 400, 600])
      for (const levels of [2, 4, 6]) combos.push({ width, height, depth, levels });

describe('storageShelfModel', () => {
  it('oletusarvoilla rakentuu kuvan mukaisesti', () => {
    const r = build();
    expect(storageShelfModel.id).toBe('storage-shelf');
    expect(storageShelfModel.category).toBe('storage');
    expect(storageShelfModel.difficulty).toBe(1);
    expect(r.overall).toEqual({ width: 1200, height: 1800, depth: 400 });
    expect(part(r, 'post')).toMatchObject({ profileId: '48x48', length: 1800, quantity: 4 });
    expect(part(r, 'rail')).toMatchObject({ profileId: '48x98', length: 1200, quantity: 8 });
    expect(part(r, 'end-rail')).toMatchObject({ profileId: '22x95', length: 304, quantity: 8 });
    // Tolppien väli 1200 − 2 × (22 + 48) = 1060 → 9 lautaa, rako (1060 − 855) / 8
    expect(part(r, 'slat')).toMatchObject({ profileId: '22x95', length: 400, quantity: 36 });
    expect(levelBottoms(r)).toEqual([102, 628, 1154, 1680]);
    expect(r.steps.length).toBe(7);
  });

  it('tasojen määrä seuraa parametria ja rajoittuu korkeuteen', () => {
    for (let levels = 2; levels <= 6; levels++) {
      const r = build({ height: 2400, levels });
      expect(levelBottoms(r).length).toBe(levels);
      expect(part(r, 'rail').quantity).toBe(2 * levels);
      expect(part(r, 'end-rail').quantity).toBe(2 * levels);
      expect(part(r, 'slat').quantity % levels).toBe(0);
    }
    expect(maxLevels(1000)).toBe(3);
    expect(maxLevels(1800)).toBe(5);
    expect(maxLevels(2400)).toBeGreaterThanOrEqual(6);
    const r = build({ height: 1000, levels: 6 });
    expect(levelBottoms(r).length).toBe(3);
    expect(r.steps.find((s) => s.id === 'mark')!.text).toContain('enintään 3 tasoa (pyydetty 6)');
    expect(build({ height: 1000, levels: 3 }).steps.find((s) => s.id === 'mark')!.text).not.toContain('enintään');
  });

  it('tolpat 48×98 korkeissa hyllyissä', () => {
    expect(part(build({ height: 2000 }), 'post').profileId).toBe('48x48');
    const tall = part(build({ height: 2010 }), 'post');
    expect(tall.profileId).toBe('48x98');
    // Leveä puoli syvyyssuuntaan
    for (const b of tall.placements) expect(b.sz).toBe(98);
  });

  it('tasolaudat: reunimmaiset tolppia vasten, pienet tasaiset raot', () => {
    for (const width of [600, 900, 1200, 1530, 2000]) {
      const { count, gap } = slatLayout(width - 140);
      expect(count * 95 + (count - 1) * gap).toBeCloseTo(width - 140, 6);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(30);
      const r = build({ width });
      const level0 = part(r, 'slat')
        .placements.filter((b) => b.y < 300)
        .sort((a, b) => a.x - b.x);
      expect(level0.length).toBe(count);
      expect(range(level0[0], 'x')[0]).toBeCloseTo(-(width / 2 - 70), 6);
      expect(range(level0[level0.length - 1], 'x')[1]).toBeCloseTo(width / 2 - 70, 6);
    }
  });

  it.each(combos)('geometria on eheä %o', (values) => {
    const r = storageShelfModel.build(values);
    const boxes = allBoxes(r);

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
    expect(Math.max(...ys.map((y) => y[1]))).toBeCloseTo(values.height, 6);
    expect(Math.min(...xs.map((x) => x[0]))).toBeCloseTo(-values.width / 2, 6);
    expect(Math.max(...xs.map((x) => x[1]))).toBeCloseTo(values.width / 2, 6);
    expect(Math.min(...zs.map((z) => z[0]))).toBeCloseTo(-values.depth / 2, 6);
    expect(Math.max(...zs.map((z) => z[1]))).toBeCloseTo(values.depth / 2, 6);
    expect(r.overall).toEqual({ width: values.width, height: values.height, depth: values.depth });

    // Tolpat lattiasta ylös, ylimmät tasolaudat tolppien tasalla
    for (const b of part(r, 'post').placements) {
      expect(range(b, 'y')[0]).toBeCloseTo(0, 6);
      expect(b.sy).toBe(values.height);
    }
    const slatTop = Math.max(...part(r, 'slat').placements.map((b) => range(b, 'y')[1]));
    expect(slatTop).toBeCloseTo(values.height, 6);

    // Tasot: alimman alle noin 100 mm, tasoille vähintään 200 mm vapaata korkeutta
    const bottoms = levelBottoms(r);
    expect(bottoms.length).toBe(Math.min(values.levels, maxLevels(values.height)));
    expect(bottoms[0]).toBeGreaterThanOrEqual(100);
    expect(bottoms[0]).toBeLessThan(110);
    for (let i = 1; i < bottoms.length; i++) expect(bottoms[i] - bottoms[i - 1] - 120).toBeGreaterThanOrEqual(200);

    // Jokainen johde on kiinni kahdessa tolpassa, päätypuu kahdessa tolpassa
    const posts = part(r, 'post').placements;
    for (const id of ['rail', 'end-rail'])
      for (const b of part(r, id).placements) expect(posts.filter((p) => faceContact(b, p)).length, id).toBe(2);
    // Takajohteet seinää vasten
    expect(part(r, 'rail').placements.filter((b) => Math.abs(range(b, 'z')[0] + values.depth / 2) < EPS).length).toBe(
      bottoms.length,
    );
    // Jokainen tasolauta lepää kahdella johteella
    const rails = part(r, 'rail').placements;
    for (const s of part(r, 'slat').placements) {
      const under = rails.filter((b) => faceContact(s, b) && Math.abs(range(b, 'y')[1] - range(s, 'y')[0]) < EPS);
      expect(under.length).toBe(2);
    }
  });

  it('ruuvit eivät tule läpi', () => {
    const r = build();
    const post = part(r, 'post').placements[0];
    // 5×80 johteen (48) läpi tolppaan
    expect(80 - 48).toBeLessThan(post.sz);
    // 4,5×50 päätypuun (22) läpi tolpan kylkeen
    expect(50 - 22).toBeLessThan(post.sx);
    // 4×40 tasolaudan (22) läpi johteen yläsyrjään
    expect(40 - 22).toBeLessThan(part(r, 'rail').placements[0].sy);
  });

  it('kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon', () => {
    for (const values of [defaults(), { ...defaults(), width: 2000, height: 2400, levels: 6 }, { ...defaults(), width: 600, height: 1000, levels: 2 }]) {
      const r = storageShelfModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));

      for (const f of r.fasteners) {
        expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      const plugs = r.fasteners.find((f) => f.fastenerId === 'wall-plug-8')?.quantity;
      expect(plugs).toBe(values.width >= 1400 ? 3 : 2);
      expect(r.fasteners.find((f) => f.fastenerId === 'screw-6x120')?.quantity).toBe(plugs);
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

  it('vaiheissa on todelliset mitat ja seinäkiinnitys tulpilla', () => {
    const r = build();
    const all = r.steps.map((s) => s.text).join(' ');
    expect(all).toContain(fiMm(1800)); // tolpat
    expect(all).toContain(fiMm(1200)); // johteet
    expect(all).toContain('304 mm'); // päätypuut
    expect(all).toContain(`200, 726, ${fiNum(1252)} ja ${fiMm(1778)}`); // johteiden yläreunat
    expect(all).toContain('102 mm'); // alimman tason alla
    const anchor = r.steps.find((s) => s.id === 'anchor')!.text;
    expect(anchor).toMatch(/tulppa/);
    expect(anchor).toMatch(/kaadu/);
    expect(anchor).toContain('2 × 6×120');
  });
});
