import { expect } from 'vitest';
import { PROFILES, FASTENERS, TOOLS } from '../core/materials';
import { optimizeCuts } from '../core/cutOptimizer';
import type { Box, BuildResult } from '../core/types';

// Mallitestien yhteiset geometriatarkistukset.

export const EPS = 1e-6;
type Axis = 'x' | 'y' | 'z';
const AXES: Axis[] = ['x', 'y', 'z'];

export const range = (b: Box, axis: Axis): [number, number] => {
  const c = b[axis];
  const s = axis === 'x' ? b.sx : axis === 'y' ? b.sy : b.sz;
  return [c - s / 2, c + s / 2];
};

const overlap = (a: Box, b: Box, axis: Axis) => {
  const [a0, a1] = range(a, axis);
  const [b0, b1] = range(b, axis);
  return Math.min(a1, b1) - Math.max(a0, b0);
};

export const intersects = (a: Box, b: Box) => AXES.every((ax) => overlap(a, b, ax) > EPS);
const touches = (a: Box, b: Box) => AXES.every((ax) => overlap(a, b, ax) > -EPS) && !intersects(a, b);
/** Pintakosketus: kahdella akselilla aito päällekkäisyys. */
export const faceContact = (a: Box, b: Box) =>
  touches(a, b) && AXES.filter((ax) => overlap(a, b, ax) > EPS).length === 2;

export const allBoxes = (r: BuildResult) =>
  r.parts.flatMap((p) => p.placements.map((b, i) => ({ label: `${p.id}#${i}`, b })));

export const part = (r: BuildResult, id: string) => {
  const p = r.parts.find((x) => x.id === id);
  if (!p) throw new Error(`osa puuttuu: ${id}`);
  return p;
};

export interface GeometryOptions {
  /** Odotettu rakenne on yhtenäinen pintakosketuksin (ei, jos rakenteessa on useita erillisiä kappaleita). */
  connected?: boolean;
}

/** Osien eheys: määrät, profiilit, ei leikkauksia, sahattavissa, yhtenäinen, ulkomitat. */
export function expectSoundGeometry(r: BuildResult, { connected = true }: GeometryOptions = {}) {
  for (const p of r.parts) {
    expect(p.placements.length, p.id).toBe(p.quantity);
    expect(p.quantity).toBeGreaterThan(0);
    expect(p.length).toBeGreaterThan(0);
    const profile = PROFILES.find((pr) => pr.id === p.profileId);
    expect(profile, p.profileId).toBeDefined();
    for (const b of p.placements) {
      const sizes = [b.sx, b.sy, b.sz];
      for (const s of sizes) expect(s, p.id).toBeGreaterThan(0);
      const li = sizes.findIndex((s) => Math.abs(s - p.length) < EPS);
      expect(li, `${p.id}: pituus ${p.length}`).toBeGreaterThanOrEqual(0);
      sizes.splice(li, 1);
      const ti = sizes.findIndex((s) => Math.abs(s - profile!.thickness) < EPS);
      expect(ti, `${p.id}: paksuus`).toBeGreaterThanOrEqual(0);
      sizes.splice(ti, 1);
      expect(sizes[0], `${p.id}: leveys`).toBeLessThanOrEqual(profile!.width + EPS);
    }
  }
  expect(optimizeCuts(r.parts).unplaceable).toEqual([]);

  const boxes = allBoxes(r);
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++)
      expect(intersects(boxes[i].b, boxes[j].b), `${boxes[i].label} × ${boxes[j].label}`).toBe(false);

  if (connected) {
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
    expect(seen.size, 'rakenne ei ole yhtenäinen').toBe(boxes.length);
  }

  // Ulkomitat vastaavat overall-arvoja ja alin pinta on lattiassa
  const ext = (axis: Axis) => {
    const rs = boxes.map(({ b }) => range(b, axis));
    return [Math.min(...rs.map((x) => x[0])), Math.max(...rs.map((x) => x[1]))];
  };
  const [x0, x1] = ext('x');
  const [y0, y1] = ext('y');
  const [z0, z1] = ext('z');
  expect(y0).toBeCloseTo(0, 6);
  expect(x1 - x0).toBeCloseTo(r.overall.width, 6);
  expect(y1 - y0).toBeCloseTo(r.overall.height, 6);
  expect(z1 - z0).toBeCloseTo(r.overall.depth, 6);
  expect(x0 + x1).toBeCloseTo(0, 6);
  expect(z0 + z1).toBeCloseTo(0, 6);
}

/** Kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon ja mallin osiin. */
export function expectValidReferences(r: BuildResult, stepRange: [number, number] = [5, 8]) {
  const partIds = new Set(r.parts.map((p) => p.id));
  for (const f of r.fasteners) {
    expect(FASTENERS.some((x) => x.id === f.fastenerId), f.fastenerId).toBe(true);
    expect(f.quantity).toBeGreaterThan(0);
  }
  for (const t of r.toolIds) expect(TOOLS.some((x) => x.id === t), t).toBe(true);
  expect(r.steps.length).toBeGreaterThanOrEqual(stepRange[0]);
  expect(r.steps.length).toBeLessThanOrEqual(stepRange[1]);
  for (const s of r.steps) {
    expect(s.text.length).toBeGreaterThan(20);
    expect(s.highlightPartIds.length).toBeGreaterThan(0);
    for (const id of [...s.highlightPartIds, ...(s.assemblesPartIds ?? [])]) expect(partIds.has(id), id).toBe(true);
    expect(s.toolIds.length).toBeGreaterThan(0);
    for (const t of s.toolIds) expect(r.toolIds).toContain(t);
  }
  expect(new Set(r.steps.map((s) => s.id)).size).toBe(r.steps.length);
}
