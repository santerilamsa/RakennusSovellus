import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { NIGHTSTAND_TEXTS, type NightstandTextCtx } from './nightstand.texts';
import { bestBoardRows } from './storageChest';

// Yöpöytä: nelijalkarunko, kansitaso ja alahylly.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 4 jalkaa 48×48 (pituus = korkeus − kannen paksuus) kannen reunasta OVERHANG mm sisään.
// - Jalkojen välissä kannen alla vyö 22×70: pitkät vyöt (X) ja lyhyet vyöt (Z).
// - Alahyllyn kehys: 22×45 lappeellaan jalkojen välissä (neljä rimaa), hyllytason alapinta SHELF-korkeudella.
// - Alahyllyn laudat poikittain (X) lyhyiden rimojen päällä jalkojen välissä, tiiviisti vierekkäin.
// - Kansi: 22 mm:n laudat pituussuunnassa tiiviisti vierekkäin (bestBoardRows, kuten lasten pöydässä).
// Ruuvit: 5×80 jalan (48) läpi vyön tai riman päähän → 32 mm; 4,5×50 kansilaudan (22) läpi vyön
// yläsyrjään → 28 mm; 4×40 hyllylaudan (22) läpi rimaan → 18 mm.

const T = 22; // kannen, hyllylautojen ja vyön paksuus
const LEG = 48; // jalat 48×48
const APRON_H = 70; // vyön leveys
const RAIL_W = 45; // hyllyriman leveys (22×45 lappeellaan)
const OVERHANG = 15; // kannen ylitys jalan ulkopinnasta

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Hyllytason yläpinnan korkeus lattiasta: noin kolmannes korkeudesta, 10 mm:n tarkkuudella. */
export const shelfTopFor = (height: number) => Math.round(height / 30) * 10;

/** Laudat peräkkäin `start`-kohdasta alkaen (keskipisteet). */
const rowCenters = (start: number, rows: number[]) => {
  let at = start;
  return rows.map((w) => {
    const c = at + w / 2;
    at += w;
    return c;
  });
};

/**
 * Yöpöytä valitulla kielellä. Kieli vaikuttaa vain teksteihin (nightstand.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createNightstandModel(lang: Lang = 'fi'): ProjectModel {
  const tx = NIGHTSTAND_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'nightstand',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'furniture',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 350, max: 550, step: 10, default: 420 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 300, max: 450, step: 10, default: 350 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 450, max: 700, step: 10, default: 550, help: tx.params.heightHelp },
    ],
    build(v) {
      const W = v.width;
      const D = v.depth;
      const H = v.height;
      const legLen = H - T;
      const legX = W / 2 - OVERHANG - LEG / 2;
      const legZ = D / 2 - OVERHANG - LEG / 2;
      const longLen = 2 * legX - LEG; // jalkojen sisäpintojen väli X-suunnassa
      const shortLen = 2 * legZ - LEG; // jalkojen sisäpintojen väli Z-suunnassa
      const apronY = legLen - APRON_H / 2;
      const shelfTop = shelfTopFor(H);
      const railY = shelfTop - T - T / 2; // riman keskikohta (rima on hyllylaudan alla)
      const shelfLen = 2 * legX + RAIL_W; // hyllylauta ulottuu lyhyiden rimojen ulkopintoihin
      const clearAbove = legLen - APRON_H - shelfTop; // vapaa korkeus hyllyn ja vyön välissä

      const top = bestBoardRows(D);
      const shelf = bestBoardRows(shortLen);
      const topZ = rowCenters(-D / 2, top.rows);
      const shelfZ = rowCenters(-shortLen / 2, shelf.rows);

      const parts: Part[] = [
        {
          id: 'leg',
          name: tx.parts.leg,
          profileId: '48x48',
          length: legLen,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * legX, legLen / 2, sz * legZ, LEG, legLen, LEG))),
        },
        { id: 'long-apron', name: tx.parts.longApron, profileId: '22x70', length: longLen, quantity: 2, placements: [-1, 1].map((s) => box(0, apronY, s * legZ, longLen, APRON_H, T)) },
        { id: 'short-apron', name: tx.parts.shortApron, profileId: '22x70', length: shortLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, apronY, 0, T, APRON_H, shortLen)) },
        { id: 'low-long-rail', name: tx.parts.lowLongRail, profileId: '22x45', length: longLen, quantity: 2, placements: [-1, 1].map((s) => box(0, railY, s * legZ, longLen, T, RAIL_W)) },
        { id: 'low-short-rail', name: tx.parts.lowShortRail, profileId: '22x45', length: shortLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, railY, 0, RAIL_W, T, shortLen)) },
        {
          id: 'shelf-board',
          name: tx.parts.shelf,
          profileId: shelf.profile.id,
          length: shelfLen,
          quantity: shelf.rows.length,
          placements: shelf.rows.map((w, i) => box(0, shelfTop - T / 2, shelfZ[i], shelfLen, T, w)),
        },
        {
          id: 'top-board',
          name: tx.parts.top,
          profileId: top.profile.id,
          length: W,
          quantity: top.rows.length,
          placements: top.rows.map((w, i) => box(0, H - T / 2, topZ[i], W, T, w)),
        },
      ];

      const apronScrews = 8 * 2; // 8 vyöliitosta × 2 ruuvia
      const railScrews = 8; // 8 rimaliitosta × 1 ruuvi
      const topScrews = top.rows.length * 4;
      const shelfScrews = shelf.rows.length * 4;
      const ctx: NightstandTextCtx = {
        mm: nf,
        W,
        D,
        H,
        legLen,
        longLen,
        shortLen,
        shelfLen,
        shelfTop,
        railBottom: shelfTop - 2 * T,
        clearAbove,
        topBoards: top.rows.length,
        topProfile: top.profile.label,
        shelfBoards: shelf.rows.length,
        shelfProfile: shelf.profile.label,
        apronScrews,
        railScrews,
        topScrews,
        shelfScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: apronScrews + railScrews, note: tx.notes.frame(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: topScrews, note: tx.notes.top(ctx) },
        { fastenerId: 'screw-4x40', quantity: shelfScrews, note: tx.notes.shelf(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'sander'];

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
        step('ends', ['leg', 'short-apron', 'low-short-rail'], ['drill', 'bits', 'square', 'clamps']),
        step('frame', ['long-apron', 'low-long-rail'], ['drill', 'bits', 'square', 'tape']),
        step('shelf', ['shelf-board'], ['drill', 'bits', 'tape']),
        step('top', ['top-board'], ['drill', 'bits', 'tape', 'clamps']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen yöpöytä (testit). */
export const nightstandModel = createNightstandModel('fi');
