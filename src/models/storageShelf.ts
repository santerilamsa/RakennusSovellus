import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { STORAGE_SHELF_TEXTS, type StorageShelfTextCtx } from './storageShelf.texts';

// Varastohylly: vapaasti seisova autotalli- tai varastohylly, joka kiinnitetään yläosasta seinään.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta seinää vasten
// z = −syvyys/2):
// - 4 tolppaa koko korkeudelle. 48×48, korkeissa (> POST_TALL_FROM) 48×98 syvyyssuunnassa leveämpänä,
//   koska heikompi suunta on etu–taka-suuntainen huojunta.
// - Jokaisella tasolla kaksi pitkittäisjohdetta 48×98 syrjällään koko leveydelle: etujohde etutolppien
//   etupintaan ja takajohde takatolppien takapintaan. Ne kantavat kuorman ja jäykistävät hyllyn
//   pituussuunnassa (pitkittäinen jäykiste jokaisella tasolla).
// - Päätypuut 22×95 tolppaparien ulkokylkiin johteiden väliin, yläreuna johteen yläreunan tasalle.
// - Tasolaudat 22×95 syvyyssuunnassa johteiden päällä tolppien sisäpintojen välissä, pienin raoin.
// - Ylimmän tason laudat ovat tolppien yläpään tasalla. Alimman tason alle jää noin BOTTOM_CLEAR mm.
// Ruuvit: 5×80 johteen (48) läpi tolppaan → 32 mm < 48; 4,5×50 päätypuun (22) läpi tolpan kylkeen
// → 28 mm < 48; 4×40 tasolaudan (22) läpi johteen yläsyrjään → 18 mm; seinään 6×120 takajohteen (48) läpi
// → 72 mm seinään tulpan kanssa.

const SLAT_T = 22; // tasolaudan paksuus
const SLAT_W = 95; // tasolaudan leveys (22×95)
const RAIL_T = 48; // johteen paksuus (Z)
const RAIL_H = 98; // johteen korkeus (Y)
const END_T = 22; // päätypuun paksuus (X)
const END_H = 95; // päätypuun korkeus (Y)
const POST_X = 48; // tolpan leveys X-suunnassa
const POST_TALL_FROM = 2000; // tätä korkeammissa 48×98-tolpat
const BOTTOM_CLEAR = 100; // alimman tason alle jäävä tila (noin)
const MIN_CLEAR = 200; // vapaa korkeus tasojen välissä vähintään
const MAX_GAP = 30; // tasolautojen rako enintään
const WALL_SCREWS_WIDE_FROM = 1400; // tätä leveämpi: 3 seinäruuvia

const LEVEL_H = RAIL_H + SLAT_T; // yhden tason rakennekorkeus

/** Montako tasoa mahtuu korkeuteen `height`, kun tasojen väliin jää vähintään MIN_CLEAR mm. */
export function maxLevels(height: number): number {
  return Math.max(1, Math.floor((height - LEVEL_H - BOTTOM_CLEAR) / (MIN_CLEAR + LEVEL_H)) + 1);
}

/** Tasolautojen määrä ja rako, kun reunimmaiset laudat ovat tolppia vasten. */
export function slatLayout(innerWidth: number): { count: number; gap: number } {
  let count = Math.max(2, Math.ceil((innerWidth + MAX_GAP) / (SLAT_W + MAX_GAP)));
  while (count > 1 && count * SLAT_W > innerWidth) count--;
  return { count, gap: count > 1 ? (innerWidth - count * SLAT_W) / (count - 1) : 0 };
}

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Varastohylly valitulla kielellä. Kieli vaikuttaa vain teksteihin (storageShelf.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createStorageShelfModel(lang: Lang = 'fi'): ProjectModel {
  const tx = STORAGE_SHELF_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'storage-shelf',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'storage',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 600, max: 2000, step: 10, default: 1200 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 1000, max: 2400, step: 10, default: 1800 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 300, max: 600, step: 10, default: 400 },
      {
        id: 'levels',
        label: tx.params.levels,
        unit: 'kpl',
        min: 2,
        max: 6,
        step: 1,
        default: 4,
        help: tx.params.levelsHelp,
      },
    ],
    build(v) {
      const W = v.width;
      const H = v.height;
      const D = v.depth;
      const requestedLevels = Math.max(2, Math.round(v.levels ?? 4));
      const maxL = maxLevels(H);
      const levels = Math.max(2, Math.min(requestedLevels, maxL));
      const levelsLimited = levels < requestedLevels;

      const postTall = H > POST_TALL_FROM;
      const postProfile = postTall ? '48x98' : '48x48';
      const PZ = postTall ? 98 : 48;

      // Tasojen väli kokonaisina millimetreinä; pyöristysjäännös menee alimman tason alle.
      const spacing = Math.floor((H - LEVEL_H - BOTTOM_CLEAR) / (levels - 1));
      const bottom = H - LEVEL_H - (levels - 1) * spacing; // alimman johteen alareuna lattiasta
      const railBottoms = Array.from({ length: levels }, (_, i) => bottom + i * spacing);
      const clear = spacing - LEVEL_H;

      const postOuterX = W / 2 - END_T; // tolpan ulkokylki
      const postInnerX = postOuterX - POST_X; // tolpan sisäkylki
      const Wi = 2 * postInnerX; // tasolautojen tila tolppien välissä
      const endLen = D - 2 * RAIL_T; // päätypuu johteiden välissä
      const frontPostZ = D / 2 - RAIL_T - PZ / 2;
      const { count: slatsPerLevel, gap: slatGap } = slatLayout(Wi);
      const slatPitch = SLAT_W + slatGap;

      const parts: Part[] = [];

      // --- Tolpat ---
      const postX = postOuterX - POST_X / 2;
      parts.push({
        id: 'post',
        name: tx.parts.post,
        profileId: postProfile,
        length: H,
        quantity: 4,
        placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * postX, H / 2, sz * frontPostZ, POST_X, H, PZ))),
      });

      // --- Pitkittäisjohteet: etu ja taka jokaisella tasolla ---
      parts.push({
        id: 'rail',
        name: tx.parts.rail,
        profileId: '48x98',
        length: W,
        quantity: 2 * levels,
        placements: railBottoms.flatMap((y) =>
          [-1, 1].map((sz) => box(0, y + RAIL_H / 2, sz * (D / 2 - RAIL_T / 2), W, RAIL_H, RAIL_T)),
        ),
      });

      // --- Päätypuut tolppaparien ulkokyljissä, yläreuna johteen tasalla ---
      parts.push({
        id: 'end-rail',
        name: tx.parts.endRail,
        profileId: '22x95',
        length: endLen,
        quantity: 2 * levels,
        placements: railBottoms.flatMap((y) =>
          [-1, 1].map((sx) => box(sx * (W / 2 - END_T / 2), y + RAIL_H - END_H / 2, 0, END_T, END_H, endLen)),
        ),
      });

      // --- Tasolaudat johteiden päällä ---
      const slatXs = Array.from({ length: slatsPerLevel }, (_, i) => -postInnerX + SLAT_W / 2 + i * slatPitch);
      parts.push({
        id: 'slat',
        name: tx.parts.slat,
        profileId: '22x95',
        length: D,
        quantity: slatsPerLevel * levels,
        placements: railBottoms.flatMap((y) => slatXs.map((x) => box(x, y + RAIL_H + SLAT_T / 2, 0, SLAT_W, SLAT_T, D))),
      });

      // --- Kiinnikkeet ---
      const railScrews = levels * 2 * 2 * 2; // 2 johdetta × 2 päätä × 2 ruuvia
      const endScrews = levels * 2 * 2 * 2; // 2 päätypuuta × 2 tolppaa × 2 ruuvia
      const slatScrews = levels * slatsPerLevel * 4; // 2 ruuvia kumpaankin johteeseen
      const wallScrews = W >= WALL_SCREWS_WIDE_FROM ? 3 : 2;

      const ctx: StorageShelfTextCtx = {
        mm: nf,
        W,
        H,
        D,
        levels,
        requestedLevels,
        maxLevels: maxL,
        levelsLimited,
        postProfile: postTall ? '48×98' : '48×48',
        postTall,
        railLen: W,
        endLen,
        slatLen: D,
        slatsPerLevel,
        slatTotal: slatsPerLevel * levels,
        slatGap,
        spacing,
        bottom,
        clear,
        railTops: railBottoms.map((y) => y + RAIL_H),
        postSpan: W - 2 * END_T,
        diagonal: Math.round(Math.hypot(W - 2 * END_T, H)),
        sideDiagonal: Math.round(Math.hypot(D, H)),
        railScrews,
        endScrews,
        slatScrews,
        wallScrews,
        heightToDepth: Math.round((H / D) * 10) / 10,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: railScrews, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: endScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-4x40', quantity: slatScrews, note: tx.notes.screw40(ctx) },
        { fastenerId: 'screw-6x120', quantity: wallScrews, note: tx.notes.screw120 },
        { fastenerId: 'wall-plug-8', quantity: wallScrews, note: tx.notes.wallPlug },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];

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
      const steps: BuildStep[] = [
        step('cut', ['post', 'rail', 'end-rail', 'slat'], ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['post'], ['tape', 'square', 'pencil'], []),
        step('ends', ['post', 'end-rail'], ['drill', 'bits', 'clamps', 'square']),
        step('rails', ['rail', 'post'], ['drill', 'bits', 'clamps', 'tape', 'square']),
        step('slats', ['slat'], ['drill', 'bits', 'tape', 'pencil']),
        step('finish', ['post', 'rail', 'end-rail', 'slat'], ['sander']),
        step('anchor', ['rail', 'post'], ['level', 'tape', 'pencil', 'drill', 'bits']),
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

/** Suomenkielinen varastohylly (testit). */
export const storageShelfModel = createStorageShelfModel('fi');
