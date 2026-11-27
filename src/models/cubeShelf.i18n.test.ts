import { describe, expect, it } from "vitest";
import { optimizeCuts } from "../core/cutOptimizer";
import { buildShoppingList } from "../core/shoppingList";
import type { BuildResult, ParamValues, ProjectModel } from "../core/types";
import { getI18n } from "../i18n";
import { createCubeShelfModel } from "./cubeShelf";

// Kieli vaikuttaa vain teksteihin: osat, mitat, määrät ja ostoslistan luvut ovat identtiset.

const CASES: ParamValues[] = [
  {},
  { columns: 1, rows: 1, cell: 250, depth: 120, plinth: 120 },
  { columns: 5, rows: 5, cell: 400, depth: 170, plinth: 60 },
];

const fiModel = createCubeShelfModel("fi");
const enModel = createCubeShelfModel("en");
const defaults = (m: ProjectModel): ParamValues =>
  Object.fromEntries(m.params.map((p) => [p.id, p.default]));
const values = (v: ParamValues) => ({ ...defaults(fiModel), ...v });

const numbers = (r: BuildResult) => ({
  parts: r.parts.map(({ id, profileId, length, quantity, placements }) => ({
    id,
    profileId,
    length,
    quantity,
    placements,
  })),
  fasteners: r.fasteners.map(({ fastenerId, quantity }) => ({
    fastenerId,
    quantity,
  })),
  toolIds: r.toolIds,
  steps: r.steps.map(({ id, highlightPartIds, assemblesPartIds, toolIds }) => ({
    id,
    highlightPartIds,
    assemblesPartIds,
    toolIds,
  })),
  overall: r.overall,
});

const shopping = (r: BuildResult, lang: "fi" | "en") => {
  const list = buildShoppingList(
    optimizeCuts(r.parts),
    r.fasteners,
    getI18n(lang).shoppingLabels,
  );
  return {
    total: list.total,
    lines: list.lines.map(({ kind, itemId, quantity, unitPrice, total }) => ({
      kind,
      itemId,
      quantity,
      unitPrice,
      total,
    })),
  };
};

describe("kuutiohylly molemmilla kielillä", () => {
  it("parametrit ovat samat (vain nimet eroavat)", () => {
    const strip = (m: ProjectModel) =>
      m.params.map(({ id, unit, min, max, step, default: d }) => ({
        id,
        unit,
        min,
        max,
        step,
        d,
      }));
    expect(strip(enModel)).toEqual(strip(fiModel));
    expect(enModel.id).toBe(fiModel.id);
    expect(enModel.name).not.toBe(fiModel.name);
  });

  it.each(CASES)(
    "osat, mitat ja ostoslistan luvut ovat identtiset: %o",
    (v) => {
      const fi = fiModel.build(values(v));
      const en = enModel.build(values(v));
      expect(numbers(en)).toEqual(numbers(fi));
      expect(shopping(en, "en")).toEqual(shopping(fi, "fi"));
    },
  );

  it.each(CASES)("englanninkielisissä teksteissä ei ole suomea: %o", (v) => {
    const en = enModel.build(values(v));
    const texts = [
      enModel.name,
      enModel.description,
      ...enModel.params.flatMap((p) => [p.label, p.help ?? ""]),
      ...en.parts.map((p) => p.name),
      ...en.fasteners.map((f) => f.note ?? ""),
      ...en.steps.flatMap((s) => [s.title, s.text]),
    ];
    for (const t of texts) expect(t).not.toMatch(/[äöÄÖ]| ja /);
    expect(en.steps.map((s) => s.text).join(" ")).toMatch(/4\.5×50/);
  });
});
