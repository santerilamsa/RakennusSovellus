import { describe, expect, it } from "vitest";
import type { Box, BuildResult, ParamValues } from "../core/types";
import { FASTENERS, PROFILES, TOOLS } from "../core/materials";
import { optimizeCuts } from "../core/cutOptimizer";
import { columnHeight, stepShelfModel } from "./stepShelf";

const EPS = 1e-6;

const defaults = (): ParamValues =>
  Object.fromEntries(stepShelfModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult =>
  stepShelfModel.build({ ...defaults(), ...over });

const part = (r: BuildResult, id: string) => {
  const p = r.parts.find((x) => x.id === id);
  if (!p) throw new Error(`osa puuttuu: ${id}`);
  return p;
};

const range = (b: Box, axis: "x" | "y" | "z"): [number, number] => {
  const c = b[axis];
  const s = axis === "x" ? b.sx : axis === "y" ? b.sy : b.sz;
  return [c - s / 2, c + s / 2];
};
const overlap = (a: Box, b: Box, axis: "x" | "y" | "z") => {
  const [a0, a1] = range(a, axis);
  const [b0, b1] = range(b, axis);
  return Math.min(a1, b1) - Math.max(a0, b0);
};
const intersects = (a: Box, b: Box) =>
  (["x", "y", "z"] as const).every((ax) => overlap(a, b, ax) > EPS);
const touches = (a: Box, b: Box) =>
  (["x", "y", "z"] as const).every((ax) => overlap(a, b, ax) > -EPS) &&
  !intersects(a, b);
const faceContact = (a: Box, b: Box) =>
  touches(a, b) &&
  (["x", "y", "z"] as const).filter((ax) => overlap(a, b, ax) > EPS).length ===
    2;
const allBoxes = (r: BuildResult) =>
  r.parts.flatMap((p) =>
    p.placements.map((b, i) => ({ label: `${p.id}#${i}`, b })),
  );

const combos: ParamValues[] = [];
for (const steps of [2, 3, 4, 5])
  for (const cell of [250, 330, 400])
    for (const depth of [120, 145, 195]) combos.push({ steps, cell, depth });

describe("stepShelfModel", () => {
  it("oletusarvoilla kolme porrasta", () => {
    const r = build();
    expect(stepShelfModel.id).toBe("step-shelf");
    expect(stepShelfModel.category).toBe("storage");
    // 3 × 330 + 4 × 22 = 1078
    expect(r.overall).toEqual({ width: 1078, height: 1078, depth: 195 });
    expect(columnHeight(3, 330)).toBe(1078);
    expect(part(r, "upright-3")).toMatchObject({
      profileId: "22x195",
      length: 1078,
      quantity: 2,
    });
    expect(part(r, "upright-2")).toMatchObject({ length: 726, quantity: 1 });
    expect(part(r, "upright-1")).toMatchObject({ length: 374, quantity: 1 });
    // Sarakkeissa 3, 2 ja 1 lokeroa → 4 + 3 + 2 vaakatasoa
    expect(part(r, "shelf")).toMatchObject({ length: 330, quantity: 9 });
    expect(part(r, "back-rail")).toMatchObject({
      profileId: "22x70",
      length: 330,
      quantity: 3,
    });
    expect(r.steps.length).toBe(6);
  });

  it.each(combos)("geometria on eheä %o", (values) => {
    const r = stepShelfModel.build(values);
    const boxes = allBoxes(r);
    const n = values.steps;

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      const profile = PROFILES.find((pr) => pr.id === p.profileId)!;
      expect(profile, p.profileId).toBeDefined();
      for (const b of p.placements) {
        const sizes = [b.sx, b.sy, b.sz];
        const li = sizes.findIndex((s) => Math.abs(s - p.length) < EPS);
        expect(li).toBeGreaterThanOrEqual(0);
        sizes.splice(li, 1);
        const ti = sizes.findIndex(
          (s) => Math.abs(s - profile.thickness) < EPS,
        );
        expect(ti).toBeGreaterThanOrEqual(0);
        sizes.splice(ti, 1);
        expect(sizes[0]).toBeLessThanOrEqual(profile.width);
      }
    }
    expect(optimizeCuts(r.parts).unplaceable).toEqual([]);

    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(
          intersects(boxes[i].b, boxes[j].b),
          `${boxes[i].label} × ${boxes[j].label}`,
        ).toBe(false);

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

    const { width: W, height: H, depth: D } = r.overall;
    const ext = (ax: "x" | "y" | "z") => {
      const rs = boxes.map(({ b }) => range(b, ax));
      return [
        Math.min(...rs.map((v) => v[0])),
        Math.max(...rs.map((v) => v[1])),
      ];
    };
    expect(ext("x")).toEqual([-W / 2, W / 2]);
    expect(ext("y")[0]).toBeCloseTo(0, 6);
    expect(ext("y")[1]).toBeCloseTo(H, 6);
    expect(ext("z")).toEqual([-D / 2, D / 2]);

    // Pystylaudat lattialla, n + 1 kpl, korkeudet laskevat vasemmalta oikealle (kaksi korkeinta)
    const uprights = r.parts
      .filter((p) => p.id.startsWith("upright-"))
      .flatMap((p) => p.placements)
      .sort((a, b) => a.x - b.x);
    expect(uprights.length).toBe(n + 1);
    for (const u of uprights) expect(range(u, "y")[0]).toBeCloseTo(0, 6);
    expect(uprights.map((u) => u.sy)).toEqual(
      [n, ...Array.from({ length: n }, (_, k) => n - k)].map((c) =>
        columnHeight(c, values.cell),
      ),
    );

    // Jokainen vaakataso on kahden pystylaudan välissä
    for (const s of part(r, "shelf").placements)
      expect(uprights.filter((u) => faceContact(u, s)).length).toBe(2);
    // Jokainen takarima on seinää vasten, pystylautojen välissä ja ylimmän tason alla
    for (const rail of part(r, "back-rail").placements) {
      expect(range(rail, "z")[0]).toBeCloseTo(-D / 2, 6);
      expect(uprights.filter((u) => faceContact(u, rail)).length).toBe(2);
      expect(
        part(r, "shelf").placements.some(
          (s) => faceContact(s, rail) && range(s, "y")[0] > rail.y,
        ),
      ).toBe(true);
    }
  });

  it("kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon", () => {
    for (const values of [
      defaults(),
      { steps: 5, cell: 400, depth: 120 },
      { steps: 2, cell: 250, depth: 195 },
    ]) {
      const r = stepShelfModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      for (const f of r.fasteners) {
        expect(
          FASTENERS.some((x) => x.id === f.fastenerId),
          f.fastenerId,
        ).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
      }
      for (const t of r.toolIds)
        expect(
          TOOLS.some((x) => x.id === t),
          t,
        ).toBe(true);
      for (const s of r.steps) {
        expect(s.text.length).toBeGreaterThan(20);
        for (const id of s.highlightPartIds)
          expect(partIds.has(id), id).toBe(true);
        for (const t of s.toolIds) expect(r.toolIds).toContain(t);
      }
    }
  });

  it("vaiheissa on todelliset mitat", () => {
    const all = build()
      .steps.map((s) => s.text)
      .join(" ");
    expect(all).toContain("2 × 1");
    expect(all).toContain("726 mm");
    expect(all).toContain("374 mm");
    expect(all).toContain("9 vaakatasoa 330 mm");
    expect(all).toContain("0, 352 ja 704 mm");
    expect(all).toMatch(/kaatuu/);
  });
});
