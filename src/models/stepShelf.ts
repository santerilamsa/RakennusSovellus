import type {
  Box,
  BuildStep,
  FastenerUse,
  Part,
  ProjectModel,
} from "../core/types";
import { formatters, type Lang } from "../i18n/lang";
import { boardProfileFor } from "./cubeShelf";
import { STEP_SHELF_TEXTS, type StepShelfTextCtx } from "./stepShelf.texts";

// Porrashylly: porrastettu lokerohylly / tilanjakaja. Vasen sarake on `steps` lokeroa korkea ja jokainen
// seuraava sarake yhtä lokeroa matalampi, oikeanpuoleisin yhden lokeron korkuinen.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta z = −syvyys/2).
// Kaikki laudat 22 mm paksuja, vain puuta.
// - Pystylaudat (steps + 1) lattiasta ylös koko syvyydeltä. Kahden sarakkeen välinen pystylauta on
//   korkeamman (vasemman) sarakkeen korkuinen; kaksi vasemmanpuoleisinta ovat yhtä pitkiä.
// - Jokaisessa sarakkeessa vaakatasot (lokerot + 1) pystylautojen välissä: alin lattiassa, ylin
//   sarakkeen yläpäässä. Kaikki vaakatasot ovat lokeron levyisiä, joten ne sahataan samanmittaisiksi.
// - Jokaisen sarakkeen ylimmän lokeron takana takarima 22×70 ylimmän vaakatason alla. Rimat jäykistävät
//   sarakkeet kiertymistä vastaan; korkein sarake kiinnitetään rimansa läpi seinään.
// Ruuvit 4,5×50 pystylaudan (22) läpi vaakatason ja riman päähän → 28 mm puuhun liimattuna.
// 4×40 ylimmän vaakatason (22) läpi riman yläsyrjään → 18 mm.

const T = 22;
const RAIL_H = 70;
const DEEP_BOARD_FROM = 150; // tätä syvemmissä lautojen päihin 3 ruuvia
const LOAD_PER_CELL = 15;

const box = (
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
): Box => ({ x, y, z, sx, sy, sz });

/** Sarakkeen korkeus, kun siinä on `cells` lokeroa (sisämitta `cell`). */
export const columnHeight = (cells: number, cell: number) =>
  cells * (cell + T) + T;

/**
 * Porrashylly valitulla kielellä. Kieli vaikuttaa vain teksteihin (stepShelf.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createStepShelfModel(lang: Lang = "fi"): ProjectModel {
  const tx = STEP_SHELF_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: "step-shelf",
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: "storage",
    params: [
      {
        id: "steps",
        label: tx.params.steps,
        unit: "kpl",
        min: 2,
        max: 5,
        step: 1,
        default: 3,
        help: tx.params.stepsHelp,
      },
      {
        id: "cell",
        label: tx.params.cell,
        unit: "mm",
        min: 250,
        max: 400,
        step: 5,
        default: 330,
        help: tx.params.cellHelp,
      },
      {
        id: "depth",
        label: tx.params.depth,
        unit: "mm",
        min: 120,
        max: 195,
        step: 5,
        default: 195,
        help: tx.params.depthHelp,
      },
    ],
    build(v) {
      const n = Math.min(5, Math.max(2, Math.round(v.steps ?? 3)));
      const C = v.cell;
      const D = v.depth;
      const W = n * C + (n + 1) * T;
      const H = columnHeight(n, C);
      const board = boardProfileFor(D);
      const ripped = board.width > D;

      // Sarake j (0 = vasen): n − j lokeroa.
      const colCells = Array.from({ length: n }, (_, j) => n - j);
      const colX = (j: number) => -W / 2 + T + j * (C + T) + C / 2;
      const uprightX = (k: number) => -W / 2 + T / 2 + k * (C + T);
      // Pystylauta k (0..n): vasemman puoleisen (korkeamman) sarakkeen korkuinen.
      const uprightCells = (k: number) => (k === 0 ? n : n - k + 1);

      const parts: Part[] = [];

      // --- Pystylaudat korkeuden mukaan ryhmiteltyinä, korkeimmat ensin ---
      for (let cells = n; cells >= 1; cells--) {
        const ks = Array.from({ length: n + 1 }, (_, k) => k).filter(
          (k) => uprightCells(k) === cells,
        );
        const len = columnHeight(cells, C);
        parts.push({
          id: `upright-${cells}`,
          name: tx.parts.upright(cells),
          profileId: board.id,
          length: len,
          quantity: ks.length,
          placements: ks.map((k) => box(uprightX(k), len / 2, 0, T, len, D)),
        });
      }

      // --- Vaakatasot ---
      const shelfPlacements = colCells.flatMap((cells, j) =>
        Array.from({ length: cells + 1 }, (_, i) =>
          box(colX(j), i * (C + T) + T / 2, 0, C, T, D),
        ),
      );
      parts.push({
        id: "shelf",
        name: tx.parts.shelf,
        profileId: board.id,
        length: C,
        quantity: shelfPlacements.length,
        placements: shelfPlacements,
      });

      // --- Takarimat sarakkeiden ylimpiin lokeroihin ---
      parts.push({
        id: "back-rail",
        name: tx.parts.backRail,
        profileId: "22x70",
        length: C,
        quantity: n,
        placements: colCells.map((cells, j) =>
          box(
            colX(j),
            cells * (C + T) - RAIL_H / 2,
            -D / 2 + T / 2,
            C,
            RAIL_H,
            T,
          ),
        ),
      });

      // --- Kiinnikkeet ---
      const perEnd = D > DEEP_BOARD_FROM ? 3 : 2;
      const shelfScrews = shelfPlacements.length * 2 * perEnd;
      const railEndScrews = n * 2 * 2;
      const railTopScrews = n * 2;
      const wallScrews = 2;

      const ctx: StepShelfTextCtx = {
        mm: nf,
        n,
        C,
        W,
        H,
        D,
        boardLabel: board.label,
        ripped,
        uprights: parts
          .filter((p) => p.id.startsWith("upright-"))
          .map((p) => ({ count: p.quantity, length: p.length })),
        shelfCount: shelfPlacements.length,
        cells: colCells.reduce((s, c) => s + c, 0),
        pitch: C + T,
        marks: Array.from({ length: n }, (_, i) => i * (C + T)),
        perEnd,
        shelfScrews,
        railEndScrews,
        railTopScrews,
        wallScrews,
        diagonal: Math.round(Math.hypot(C + 2 * T, H)),
        heightToDepth: Math.round((H / D) * 10) / 10,
        loadPerCell: LOAD_PER_CELL,
      };

      const fasteners: FastenerUse[] = [
        {
          fastenerId: "screw-4.5x50",
          quantity: shelfScrews + railEndScrews,
          note: tx.notes.screw50(ctx),
        },
        {
          fastenerId: "screw-4x40",
          quantity: railTopScrews,
          note: tx.notes.screw40(ctx),
        },
        { fastenerId: "glue-wood", quantity: 1, note: tx.notes.glue },
        {
          fastenerId: "screw-6x120",
          quantity: wallScrews,
          note: tx.notes.screw120,
        },
        {
          fastenerId: "wall-plug-8",
          quantity: wallScrews,
          note: tx.notes.wallPlug,
        },
      ];

      const toolIds = [
        "tape",
        "square",
        "pencil",
        "circular-saw",
        "miter-saw",
        "drill",
        "bits",
        "clamps",
        "level",
        "sander",
      ];

      // --- Vaiheet ---
      const S = tx.steps;
      const step = (
        id: keyof typeof S,
        highlightPartIds: string[],
        stepToolIds: string[],
        assemblesPartIds?: string[],
      ): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        ...(assemblesPartIds ? { assemblesPartIds } : {}),
        toolIds: stepToolIds,
      });
      const uprightIds = parts
        .filter((p) => p.id.startsWith("upright-"))
        .map((p) => p.id);
      const allParts = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step("cut", allParts, [
          "tape",
          "square",
          "pencil",
          "circular-saw",
          "miter-saw",
        ]),
        step("mark", uprightIds, ["tape", "square", "pencil"], []),
        step(
          "frame",
          [...uprightIds, "shelf"],
          ["drill", "bits", "clamps", "square"],
        ),
        step("rails", ["back-rail"], ["drill", "bits", "clamps"]),
        step("finish", allParts, ["sander"]),
        step(
          "anchor",
          ["back-rail", `upright-${n}`],
          ["level", "tape", "pencil", "drill", "bits"],
        ),
      ];

      return {
        parts,
        fasteners,
        toolIds,
        steps,
        overall: { width: W, height: H, depth: D },
      };
    },
  };
}

/** Suomenkielinen porrashylly (testit). */
export const stepShelfModel = createStepShelfModel("fi");
