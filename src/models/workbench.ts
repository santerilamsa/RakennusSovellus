import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { boardCenters, boardLayout } from './boardLayout';
import { slatLayout } from './storageShelf';
import { WORKBENCH_TEXTS, type WorkbenchTextCtx } from './workbench.texts';

// Työpenkki: vahva 48×98-runko, lautataso päällä ja alahylly.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 4 jalkaa 48×98 (leveä puoli syvyyssuuntaan), korkeus = penkin korkeus − tason paksuus.
// - Jalkojen ulkokylkiin (X) kaksi päätyorttia 48×98 syrjällään ja etu- ja takapintaan (Z) kaksi pitkää
//   johdetta 48×98 syrjällään. Kehyksiä on kaksi: ylhäällä (tason alla) ja alhaalla (hyllyn alla).
// - Ylempään kehykseen poikittaisjohteet (cross-rail) enintään CROSS_SPACING välein,
//   jotta taso ei notku keskeltä.
// - Taso: 22 mm:n laudat pituussuunnassa johteiden ja poikittaisjohteiden päällä, reunat tasan.
// - Alahylly: 22×95-laudat syvyyssuunnassa alempien pitkien johteiden päällä jalkojen välissä.
// Ruuvit: 5×80 johteen tai päätyortin (48) läpi jalkaan → 32 mm < 48/98; 4×40 hyllylauta (22) → 18 mm;
// 4,5×50 tasolauta (22) → 28 mm johteen (98) yläsyrjään.

const LEG_X = 48; // jalan paksuus pituussuunnassa
const LEG_Z = 98; // jalan leveys syvyyssuunnassa
const RAIL_T = 48; // johteen ja päätyortin paksuus
const RAIL_H = 98; // johteen korkeus (syrjällään)
const TOP_T = 22; // tason ja hyllylaudan paksuus
const SHELF_W = 95; // hyllylaudan leveys
const LOWER_RAIL_BOTTOM = 200; // alahyllyn johteen alareuna lattiasta
const CROSS_SPACING = 700; // poikittaisjohteiden väli enintään

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Poikittaisjohteiden määrä (L = penkin pituus): päätyorttien väliin enintään CROSS_SPACING välein. */
export function crossRailCount(length: number): number {
  return Math.max(1, Math.ceil((length - 2 * RAIL_T) / CROSS_SPACING) - 1);
}

/**
 * Työpenkki valitulla kielellä. Kieli vaikuttaa vain teksteihin (workbench.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createWorkbenchModel(lang: Lang = 'fi'): ProjectModel {
  const tx = WORKBENCH_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'workbench',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'workshop',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 1000, max: 2400, step: 10, default: 1600 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 500, max: 800, step: 10, default: 600 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 750, max: 1000, step: 10, default: 900, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const D = v.depth;
      const H = v.height;

      const legLen = H - TOP_T;
      const upperY = legLen - RAIL_H / 2; // ylemmän kehyksen johteen keskikohta
      const lowerY = LOWER_RAIL_BOTTOM + RAIL_H / 2;
      const shelfTop = LOWER_RAIL_BOTTOM + RAIL_H + TOP_T;
      const endLen = D - 2 * RAIL_T; // päätyortti pitkien johteiden välissä
      const legX = L / 2 - RAIL_T - LEG_X / 2;
      const legZ = D / 2 - RAIL_T - LEG_Z / 2;
      const innerX = L / 2 - RAIL_T - LEG_X; // jalkojen sisäkylki (hyllylaudat tämän sisällä)

      const top = boardLayout(D);
      const topZs = boardCenters(top).map((c) => c - D / 2);
      const shelf = slatLayout(2 * innerX);
      const shelfXs = Array.from({ length: shelf.count }, (_, i) => -innerX + SHELF_W / 2 + i * (SHELF_W + shelf.gap));
      const crossN = crossRailCount(L);
      const crossPitch = (L - 2 * RAIL_T) / (crossN + 1);
      const crossXs = Array.from({ length: crossN }, (_, i) => -(L - 2 * RAIL_T) / 2 + (i + 1) * crossPitch);

      const parts: Part[] = [
        {
          id: 'leg',
          name: tx.parts.leg,
          profileId: '48x98',
          length: legLen,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * legX, legLen / 2, sz * legZ, LEG_X, legLen, LEG_Z))),
        },
        {
          id: 'rail',
          name: tx.parts.rail,
          profileId: '48x98',
          length: L,
          quantity: 4,
          placements: [lowerY, upperY].flatMap((y) => [-1, 1].map((sz) => box(0, y, sz * (D / 2 - RAIL_T / 2), L, RAIL_H, RAIL_T))),
        },
        {
          id: 'end-rail',
          name: tx.parts.endRail,
          profileId: '48x98',
          length: endLen,
          quantity: 4,
          placements: [lowerY, upperY].flatMap((y) => [-1, 1].map((sx) => box(sx * (L / 2 - RAIL_T / 2), y, 0, RAIL_T, RAIL_H, endLen))),
        },
        {
          id: 'cross-rail',
          name: tx.parts.crossRail,
          profileId: '48x98',
          length: endLen,
          quantity: crossN,
          placements: crossXs.map((x) => box(x, upperY, 0, RAIL_T, RAIL_H, endLen)),
        },
        {
          id: 'top-board',
          name: tx.parts.topBoard,
          profileId: `22x${top.width}`,
          length: L,
          quantity: top.count,
          placements: topZs.map((z) => box(0, H - TOP_T / 2, z, L, TOP_T, top.width)),
        },
        {
          id: 'shelf-board',
          name: tx.parts.shelfBoard,
          profileId: '22x95',
          length: D,
          quantity: shelf.count,
          placements: shelfXs.map((x) => box(x, shelfTop - TOP_T / 2, 0, SHELF_W, TOP_T, D)),
        },
      ];

      const frameScrews = 4 * 2 * 2 + 4 * 2 * 2; // pitkät johteet + päätyortit: 2 jalkaa × 2 ruuvia
      const crossScrews = crossN * 2 * 2; // 2 päätä × 2 ruuvia
      const topScrews = top.count * (4 + crossN); // yksi ruuvi jokaiseen tukeen: 2 johdetta + 2 päätyorttia + poikittaisjohteet
      const shelfScrews = shelf.count * 4; // 2 ruuvia kumpaankin johteeseen

      const ctx: WorkbenchTextCtx = {
        mm: nf,
        L,
        D,
        H,
        legLen,
        endLen,
        topBoards: top.count,
        topWidth: top.width,
        topGap: top.gap,
        crossN,
        crossPitch,
        shelfBoards: shelf.count,
        shelfGap: shelf.gap,
        upperTop: legLen,
        lowerTop: LOWER_RAIL_BOTTOM + RAIL_H,
        shelfTop,
        legSpan: L - 2 * RAIL_T,
        diagonal: Math.round(Math.hypot(L, D)),
        frameScrews: frameScrews + crossScrews,
        topScrews,
        shelfScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: frameScrews + crossScrews, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: topScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-4x40', quantity: shelfScrews, note: tx.notes.screw40(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];

      const S = tx.steps;
      const step = (id: keyof typeof S, highlightPartIds: string[], stepToolIds: string[], assemblesPartIds?: string[]): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        ...(assemblesPartIds ? { assemblesPartIds } : {}),
        toolIds: stepToolIds,
      });
      const all = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['leg'], ['tape', 'square', 'pencil'], []),
        step('ends', ['leg', 'end-rail'], ['drill', 'bits', 'clamps', 'square']),
        step('rails', ['rail', 'cross-rail', 'leg'], ['drill', 'bits', 'clamps', 'tape', 'square'], ['rail', 'cross-rail']),
        step('shelf', ['shelf-board'], ['drill', 'bits', 'tape', 'pencil']),
        step('top', ['top-board'], ['drill', 'bits', 'clamps', 'tape', 'level']),
        step('finish', all, ['sander', 'level'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen työpenkki (testit). */
export const workbenchModel = createWorkbenchModel('fi');
