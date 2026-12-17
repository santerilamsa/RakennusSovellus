import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { KIDS_TABLE_TEXTS, type KidsTableTextCtx } from './kidsTable.texts';
import { bestBoardRows } from './storageChest';

// Lasten pöytä: matala pöytä nelijalkarungolla ja lautatasolla.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 4 jalkaa 42×42 (pituus = korkeus − tason paksuus) tason reunasta OVERHANG mm sisään.
// - Jalkojen välissä tason alla nelikulmainen vyö 22×70: pitkät vyöt (X) ja lyhyet vyöt (Z).
// - Taso: 22 mm:n laudat pituussuunnassa tiiviisti vierekkäin, uloin lauta tarvittaessa halkaistu
//   (bestBoardRows, kuten säilytysarkun kansi). Ei rakoja, joihin sormi voisi jäädä.
// Ruuvit: 5×80 jalan (42) läpi vyön päätyyn → 38 mm; 4,5×50 tasolauta (22) → 28 mm lyhyen vyön (70) yläsyrjään.

const T = 22; // tason paksuus ja vyön paksuus
const LEG = 42; // jalat 42×42
const APRON_H = 70; // vyön leveys
const OVERHANG = 20; // tason ylitys jalan ulkopinnasta

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Lasten pöytä valitulla kielellä. Kieli vaikuttaa vain teksteihin (kidsTable.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createKidsTableModel(lang: Lang = 'fi'): ProjectModel {
  const tx = KIDS_TABLE_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'kids-table',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'kids',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 500, max: 1000, step: 50, default: 700 },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 400, max: 700, step: 50, default: 500 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 400, max: 600, step: 20, default: 480, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const W = v.width;
      const H = v.height;
      const legLen = H - T;
      const legX = L / 2 - OVERHANG - LEG / 2;
      const legZ = W / 2 - OVERHANG - LEG / 2;
      const longLen = L - 2 * OVERHANG - 2 * LEG;
      const shortLen = W - 2 * OVERHANG - 2 * LEG;
      const apronY = legLen - APRON_H / 2;

      const { profile, rows } = bestBoardRows(W);
      let zStart = -W / 2;
      const topPlacements = rows.map((w) => {
        const z = zStart + w / 2;
        zStart += w;
        return box(0, H - T / 2, z, L, T, w);
      });

      const parts: Part[] = [
        {
          id: 'leg',
          name: tx.parts.leg,
          profileId: '42x42',
          length: legLen,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * legX, legLen / 2, sz * legZ, LEG, legLen, LEG))),
        },
        { id: 'long-apron', name: tx.parts.longApron, profileId: '22x70', length: longLen, quantity: 2, placements: [-1, 1].map((s) => box(0, apronY, s * legZ, longLen, APRON_H, T)) },
        { id: 'short-apron', name: tx.parts.shortApron, profileId: '22x70', length: shortLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, apronY, 0, T, APRON_H, shortLen)) },
        { id: 'top-board', name: tx.parts.top, profileId: profile.id, length: L, quantity: rows.length, placements: topPlacements },
      ];

      const frameScrews = 8 * 2;
      const topScrews = rows.length * 4;
      const ctx: KidsTableTextCtx = { mm: nf, L, W, H, legLen, longLen, shortLen, boards: rows.length, boardProfile: profile.label, frameScrews, topScrews };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: frameScrews, note: tx.notes.frame(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: topScrews, note: tx.notes.top(ctx) },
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
        step('ends', ['leg', 'short-apron'], ['drill', 'bits', 'square', 'clamps']),
        step('frame', ['long-apron'], ['drill', 'bits', 'square', 'tape']),
        step('top', ['top-board'], ['drill', 'bits', 'tape']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: W } };
    },
  };
}

/** Suomenkielinen lasten pöytä (testit). */
export const kidsTableModel = createKidsTableModel('fi');
