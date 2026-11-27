import type {
  Box,
  BuildStep,
  FastenerUse,
  Part,
  ProjectModel,
} from "../core/types";
import { profileById, type LumberProfile } from "../core/materials";
import { formatters, type Lang } from "../i18n/lang";
import { CUBE_SHELF_TEXTS, type CubeShelfTextCtx } from "./cubeShelf.texts";

// Kuutiohylly: avoin lokerohylly, jossa on rivit × sarakkeet samankokoisia neliölokeroita.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta seinää vasten
// z = −syvyys/2). Kaikki laudat 22 mm paksuja.
// - Kaksi sivua koko korkeudelle ja syvyydelle.
// - Vaakatasot (rivit + 1) sivujen välissä koko syvyydeltä: alin lattiassa, ylin sivujen yläpään tasalla.
// - Välisienät (sarakkeet − 1 jokaisella rivillä) vaakatasojen välissä. Ne ovat 22 mm matalampia kuin
//   hylly (etureuna tasojen tasalla), jotta takarima mahtuu niiden taakse.
// - Valinnainen sokkeli (korkeus > 0): sivut ulottuvat lattiaan, alin vaakataso nousee sokkelin verran,
//   ja sen alle tulee sokkelilauta edessä (PLINTH_SETBACK sisennettynä) ja takana sivujen välissä.
// - Takarima 22×70 ylimmän rivin takana ylimmän vaakatason alla sivujen välissä. Se jäykistää hyllyn
//   kiertymistä vastaan ja hylly kiinnitetään sen läpi seinään. Ilman takaseinää lokerohylly on
//   sivusuunnassa notkea, joten seinäkiinnitys on aina mukana.
// Ruuvit 4,5×50: sivun tai vaakatason (22) läpi seuraavan laudan päähän → 28 mm puuhun. Päätypuuhun
// ruuvatessa liima on tärkeä. 4×40: riman (22) läpi välisienien takasyrjään ja vaakatason läpi riman
// yläsyrjään → 18 mm. Seinään 6×120 riman läpi.

const T = 22; // lautojen paksuus
const RAIL_H = 70; // takariman korkeus (22×70)
const RAIL_SCREW_SPACING = 250; // ylimmän tason ja riman välisten ruuvien väli enintään
const WALL_SCREWS_WIDE_FROM = 1000; // tätä leveämpi: 3 seinäruuvia
const DEEP_BOARD_FROM = 150; // tätä syvemmissä lautojen päihin 3 ruuvia
const LOAD_PER_CELL = 15; // suositeltu kuorma kg / lokero
const PLINTH_SETBACK = 20; // etusokkelin sisennys
const PLINTH_MIN = 40; // tätä matalampi sokkeli = ei sokkelia

/** Sokkelilaudan profiili (kapein ensin). */
const PLINTH_PROFILE_IDS = ["22x45", "22x70", "22x95", "22x120"];

/** Lautaprofiilit (kapein ensin). */
const BOARD_PROFILE_IDS = ["22x120", "22x145", "22x195"];

/** Kapein lautaprofiili, josta saa vähintään `width` mm leveän kappaleen. */
export function boardProfileFor(width: number): LumberProfile {
  const profiles = BOARD_PROFILE_IDS.map((id) => profileById(id)!);
  return (
    profiles.find((p) => p.width >= width) ?? profiles[profiles.length - 1]
  );
}

/** Kapein sokkelilaudan profiili, josta saa vähintään `height` mm korkean kappaleen. */
export function plinthProfileFor(height: number): LumberProfile {
  const profiles = PLINTH_PROFILE_IDS.map((id) => profileById(id)!);
  return (
    profiles.find((p) => p.width >= height) ?? profiles[profiles.length - 1]
  );
}

/** Ulkomitta, kun `cells` lokeroa (sisämitta `cell`) on rivissä 22 mm laudoin erotettuna. */
export const outerSize = (cells: number, cell: number) =>
  cells * cell + (cells + 1) * T;

const box = (
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
): Box => ({ x, y, z, sx, sy, sz });

/**
 * Kuutiohylly valitulla kielellä. Kieli vaikuttaa vain teksteihin (cubeShelf.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createCubeShelfModel(lang: Lang = "fi"): ProjectModel {
  const tx = CUBE_SHELF_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: "cube-shelf",
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: "storage",
    params: [
      {
        id: "columns",
        label: tx.params.columns,
        unit: "kpl",
        min: 1,
        max: 5,
        step: 1,
        default: 4,
      },
      {
        id: "rows",
        label: tx.params.rows,
        unit: "kpl",
        min: 1,
        max: 5,
        step: 1,
        default: 4,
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
      {
        id: "plinth",
        label: tx.params.plinth,
        unit: "mm",
        min: 0,
        max: 120,
        step: 10,
        default: 0,
        help: tx.params.plinthHelp,
      },
    ],
    build(v) {
      const cols = Math.min(5, Math.max(1, Math.round(v.columns ?? 4)));
      const rows = Math.min(5, Math.max(1, Math.round(v.rows ?? 4)));
      const C = v.cell;
      const D = v.depth;
      const W = outerSize(cols, C);
      const rawP = Math.min(120, Math.max(0, Math.round(v.plinth ?? 0)));
      const P = rawP < PLINTH_MIN ? 0 : rawP;
      const H = outerSize(rows, C) + P;
      const Wi = W - 2 * T; // sivujen väli = vaakatasojen ja riman pituus
      const Dd = D - T; // välisienän syvyys
      const board = boardProfileFor(D);
      const ripped = board.width > D;

      const parts: Part[] = [];

      // --- Sivut ---
      parts.push({
        id: "side",
        name: tx.parts.side,
        profileId: board.id,
        length: H,
        quantity: 2,
        placements: [-1, 1].map((sx) =>
          box(sx * (W / 2 - T / 2), H / 2, 0, T, H, D),
        ),
      });

      // --- Vaakatasot alhaalta ylös: alapinnat 0, C + T, ... ---
      const shelfBottoms = Array.from(
        { length: rows + 1 },
        (_, i) => P + i * (C + T),
      );
      parts.push({
        id: "shelf",
        name: tx.parts.shelf,
        profileId: board.id,
        length: Wi,
        quantity: rows + 1,
        placements: shelfBottoms.map((y) => box(0, y + T / 2, 0, Wi, T, D)),
      });

      // --- Välisienät jokaisella rivillä ---
      const dividerXs = Array.from(
        { length: cols - 1 },
        (_, i) => -W / 2 + T + (i + 1) * (C + T) - T / 2,
      );
      if (cols > 1)
        parts.push({
          id: "divider",
          name: tx.parts.divider,
          profileId: board.id,
          length: C,
          quantity: rows * (cols - 1),
          placements: shelfBottoms
            .slice(0, rows)
            .flatMap((y) =>
              dividerXs.map((x) => box(x, y + T + C / 2, T / 2, T, C, Dd)),
            ),
        });

      // --- Sokkelilaudat alimman tason alla ---
      const plinthProfile = plinthProfileFor(P);
      if (P > 0)
        parts.push({
          id: "plinth",
          name: tx.parts.plinth,
          profileId: plinthProfile.id,
          length: Wi,
          quantity: 2,
          placements: [D / 2 - PLINTH_SETBACK - T / 2, -D / 2 + T / 2].map(
            (z) => box(0, P / 2, z, Wi, P, T),
          ),
        });

      // --- Takarima ylimmän tason alla ---
      parts.push({
        id: "back-rail",
        name: tx.parts.backRail,
        profileId: "22x70",
        length: Wi,
        quantity: 1,
        placements: [box(0, H - T - RAIL_H / 2, -D / 2 + T / 2, Wi, RAIL_H, T)],
      });

      // --- Kiinnikkeet ---
      const perEnd = D > DEEP_BOARD_FROM ? 3 : 2;
      const sideScrews = (rows + 1) * 2 * perEnd; // sivujen läpi vaakatasojen päihin
      const dividerScrews = rows * (cols - 1) * 2 * perEnd; // vaakatasojen läpi välisienien päihin
      const railEndScrews = 2 * 2; // sivujen läpi riman päihin
      const railTopScrews = Math.max(2, Math.ceil(Wi / RAIL_SCREW_SPACING) + 1); // ylin taso rimaan
      const railDividerScrews = cols - 1; // riman läpi ylimmän rivin välisieniin
      const wallScrews = W >= WALL_SCREWS_WIDE_FROM ? 3 : 2;
      const plinthEndScrews = P > 0 ? 2 * 2 * 2 : 0; // sivujen läpi sokkelilautojen päihin
      const plinthTopScrews =
        P > 0 ? 2 * Math.max(2, Math.ceil(Wi / RAIL_SCREW_SPACING) + 1) : 0; // alin taso sokkeliin

      const ctx: CubeShelfTextCtx = {
        mm: nf,
        cols,
        rows,
        cells: cols * rows,
        C,
        W,
        H,
        D,
        Dd,
        Wi,
        boardLabel: board.label,
        ripped,
        sideCount: 2,
        shelfCount: rows + 1,
        dividerCount: rows * (cols - 1),
        railH: RAIL_H,
        P,
        plinthLabel: plinthProfile.label,
        plinthRipped: plinthProfile.width > P,
        plinthSetback: PLINTH_SETBACK,
        plinthEndScrews,
        plinthTopScrews,
        pitch: C + T,
        shelfBottoms,
        dividerOffsets: dividerXs.map((x) => x + W / 2 - T / 2 - T),
        perEnd,
        sideScrews,
        dividerScrews,
        railEndScrews,
        railTopScrews,
        railDividerScrews,
        wallScrews,
        diagonal: Math.round(Math.hypot(W, H)),
        loadPerCell: LOAD_PER_CELL,
      };

      const screws50 =
        sideScrews + dividerScrews + railEndScrews + plinthEndScrews;
      const screws40 = railTopScrews + railDividerScrews + plinthTopScrews;
      const fasteners: FastenerUse[] = [
        {
          fastenerId: "screw-4.5x50",
          quantity: screws50,
          note: tx.notes.screw50(ctx),
        },
        {
          fastenerId: "screw-4x40",
          quantity: screws40,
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
      const allParts = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step("cut", allParts, [
          "tape",
          "square",
          "pencil",
          "circular-saw",
          "miter-saw",
        ]),
        step(
          "mark",
          cols > 1 ? ["side", "shelf"] : ["side"],
          ["tape", "square", "pencil"],
          [],
        ),
        step("frame", P > 0 ? ["side", "shelf", "plinth"] : ["side", "shelf"], [
          "drill",
          "bits",
          "clamps",
          "square",
        ]),
        ...(cols > 1
          ? [
              step(
                "dividers",
                ["divider"],
                ["drill", "bits", "clamps", "square"],
              ),
            ]
          : []),
        step("rail", ["back-rail"], ["drill", "bits", "clamps", "tape"]),
        step("finish", allParts, ["sander"]),
        step(
          "anchor",
          ["back-rail", "side"],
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

/** Suomenkielinen kuutiohylly (testit). */
export const cubeShelfModel = createCubeShelfModel("fi");
