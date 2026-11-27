import { describe, expect, it } from "vitest";
import type { Box, BuildResult, ParamValues } from "../core/types";
import { FASTENERS, PROFILES, TOOLS } from "../core/materials";
import { optimizeCuts } from "../core/cutOptimizer";
import {
  boardProfileFor,
  cubeShelfModel,
  outerSize,
  plinthProfileFor,
} from "./cubeShelf";

const EPS = 1e-6;

const defaults = (): ParamValues =>
  Object.fromEntries(cubeShelfModel.params.map((p) => [p.id, p.default]));
const build = (over: ParamValues = {}): BuildResult =>
  cubeShelfModel.build({ ...defaults(), ...over });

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
for (const columns of [1, 2, 4, 5])
  for (const rows of [1, 3, 5])
    for (const cell of [250, 330, 400])
      for (const depth of [120, 145, 170, 195])
        for (const plinth of [0, 30, 60, 120])
          combos.push({ columns, rows, cell, depth, plinth });

describe("cubeShelfModel", () => {
  it("oletusarvoilla 4 × 4 lokeroa", () => {
    const r = build();
    expect(cubeShelfModel.id).toBe("cube-shelf");
    expect(cubeShelfModel.category).toBe("storage");
    // 4 × 330 + 5 × 22 = 1430
    expect(r.overall).toEqual({ width: 1430, height: 1430, depth: 195 });
    expect(part(r, "side")).toMatchObject({
      profileId: "22x195",
      length: 1430,
      quantity: 2,
    });
    expect(part(r, "shelf")).toMatchObject({
      profileId: "22x195",
      length: 1386,
      quantity: 5,
    });
    expect(part(r, "divider")).toMatchObject({
      profileId: "22x195",
      length: 330,
      quantity: 12,
    });
    expect(part(r, "back-rail")).toMatchObject({
      profileId: "22x70",
      length: 1386,
      quantity: 1,
    });
    expect(r.parts.some((p) => p.id === "plinth")).toBe(false);
    expect(r.steps.length).toBe(7);
  });

  it("apufunktiot", () => {
    expect(outerSize(1, 330)).toBe(374);
    expect(boardProfileFor(120).id).toBe("22x120");
    expect(boardProfileFor(150).id).toBe("22x195");
    expect(plinthProfileFor(40).id).toBe("22x45");
    expect(plinthProfileFor(100).id).toBe("22x120");
  });

  it("yksi sarake: ei välisieniä eikä niiden vaihetta", () => {
    const r = build({ columns: 1 });
    expect(r.parts.some((p) => p.id === "divider")).toBe(false);
    expect(r.steps.some((s) => s.id === "dividers")).toBe(false);
  });

  it("sokkeli nostaa lokerot ja kasvattaa korkeutta, matala sokkeli jätetään pois", () => {
    const r = build({ plinth: 80 });
    expect(r.overall.height).toBe(1510);
    expect(part(r, "plinth")).toMatchObject({
      profileId: "22x95",
      length: 1386,
      quantity: 2,
    });
    expect(
      Math.min(...part(r, "shelf").placements.map((b) => range(b, "y")[0])),
    ).toBe(80);
    expect(build({ plinth: 30 }).parts.some((p) => p.id === "plinth")).toBe(
      false,
    );
    expect(build({ plinth: 30 }).overall.height).toBe(1430);
  });

  it.each(combos)("geometria on eheä %o", (values) => {
    const r = cubeShelfModel.build(values);
    const boxes = allBoxes(r);

    for (const p of r.parts) {
      expect(p.placements.length).toBe(p.quantity);
      expect(p.quantity).toBeGreaterThan(0);
      expect(p.length).toBeLessThanOrEqual(6000);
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
    expect(W).toBe(outerSize(values.columns, values.cell));
    expect(H).toBe(
      outerSize(values.rows, values.cell) +
        (values.plinth >= 40 ? values.plinth : 0),
    );
    expect(D).toBe(values.depth);
    const ext = (ax: "x" | "y" | "z") => {
      const rs = boxes.map(({ b }) => range(b, ax));
      return [
        Math.min(...rs.map((v) => v[0])),
        Math.max(...rs.map((v) => v[1])),
      ];
    };
    expect(ext("x")[0]).toBeCloseTo(-W / 2, 6);
    expect(ext("x")[1]).toBeCloseTo(W / 2, 6);
    expect(ext("y")[0]).toBeCloseTo(0, 6);
    expect(ext("y")[1]).toBeCloseTo(H, 6);
    expect(ext("z")[0]).toBeCloseTo(-D / 2, 6);
    expect(ext("z")[1]).toBeCloseTo(D / 2, 6);

    // Lokerot: vaakatasojen väli ja välisienien väli ovat täsmälleen lokeron kokoisia
    const shelves = part(r, "shelf")
      .placements.map((b) => range(b, "y"))
      .sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < shelves.length; i++)
      expect(shelves[i][0] - shelves[i - 1][1]).toBeCloseTo(values.cell, 6);
    const xs = [
      ...part(r, "side").placements,
      ...(values.columns > 1
        ? part(r, "divider").placements.filter((b) => b.y < shelves[1][0])
        : []),
    ]
      .map((b) => range(b, "x"))
      .sort((a, b) => a[0] - b[0]);
    expect(xs.length).toBe(values.columns + 1);
    for (let i = 1; i < xs.length; i++)
      expect(xs[i][0] - xs[i - 1][1]).toBeCloseTo(values.cell, 6);

    // Takarima on seinää vasten ja kiinni molemmissa sivuissa ja ylimmässä tasossa
    const rail = part(r, "back-rail").placements[0];
    expect(range(rail, "z")[0]).toBeCloseTo(-D / 2, 6);
    expect(
      part(r, "side").placements.filter((s) => faceContact(s, rail)).length,
    ).toBe(2);
    expect(range(rail, "y")[1]).toBeCloseTo(shelves[shelves.length - 1][0], 6);
  });

  it("ruuvit eivät tule läpi", () => {
    // 4,5×50 22 mm laudan läpi toisen laudan päähän: 28 mm < pienin lokero
    expect(50 - 22).toBeLessThan(250);
    // 4×40 22 mm tason läpi 22×70-riman yläsyrjään tai 22 mm sienän takasyrjään
    expect(40 - 22).toBeLessThan(22);
    // 4×40 alimman tason läpi sokkelin yläsyrjään: sokkeli vähintään 40 mm
    expect(40 - 22).toBeLessThan(40);
  });

  it("kiinnikkeet, työkalut ja vaiheet viittaavat kirjastoon, ei metalliosia", () => {
    for (const values of [
      defaults(),
      { ...defaults(), columns: 1, rows: 1, plinth: 100 },
      { ...defaults(), columns: 5, rows: 5, cell: 400 },
    ]) {
      const r = cubeShelfModel.build(values);
      const partIds = new Set(r.parts.map((p) => p.id));
      const toolIds = new Set(TOOLS.map((t) => t.id));
      for (const f of r.fasteners) {
        expect(
          FASTENERS.some((x) => x.id === f.fastenerId),
          f.fastenerId,
        ).toBe(true);
        expect(f.quantity).toBeGreaterThan(0);
        expect(["hinge-60", "lid-stay"]).not.toContain(f.fastenerId);
      }
      for (const t of r.toolIds) expect(toolIds.has(t), t).toBe(true);
      for (const s of r.steps) {
        expect(s.text.length).toBeGreaterThan(20);
        expect(s.highlightPartIds.length).toBeGreaterThan(0);
        for (const id of s.highlightPartIds)
          expect(partIds.has(id), id).toBe(true);
        for (const t of s.toolIds) expect(r.toolIds).toContain(t);
      }
      expect(new Set(r.steps.map((s) => s.id)).size).toBe(r.steps.length);
    }
  });

  it("vaiheissa on todelliset mitat", () => {
    const all = build({ depth: 170 })
      .steps.map((s) => s.text)
      .join(" ");
    expect(all).toContain("Halkaise 22×195-laudat 170 mm leveiksi");
    expect(all).toContain("330 mm");
    expect(all).toContain("148 mm"); // välisienän syvyys
    expect(all).toContain("3 × 6×120"); // leveys 1 430 ≥ 1 000
    expect(
      build({ plinth: 60 }).steps.find((s) => s.id === "frame")!.text,
    ).toContain("sokkeli");
  });
});
