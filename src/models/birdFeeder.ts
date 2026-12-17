import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { BIRD_FEEDER_TEXTS, type BirdFeederTextCtx } from './birdFeeder.texts';

// Lintulauta: pylväs, pohjalevy laudoista, reunalistat ja pieni porrastettu katto.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - Pylväs 48×48 maasta pohjalevyn alapintaan.
// - Pohjalevy: 22×95-laudat X-suunnassa pylvään päällä, syvyys = laudat × 95 (siemenet pysyvät laudalla).
// - Reunalistat 22×45 pohjalevyn reunoilla (etu, taka, sivut); niiden alta porataan vedenpoistoreiät.
// - Katon pystyt 42×42 pohjalevyn päällä, pituussuunnan päissä.
// - Katto: Box ei tue kallistusta, joten kaksilappainen katto on porrastettu: reunalaudat 22×95 (taso A)
//   pystyjen päällä, niiden päällä 22×70 (B) ja harjalauta 22×45 (C).

const POST = 48;
const BOARD_W = 95;
const T = 22;
const STRIP_H = 45;
const ROOF_POST = 42;
const ROOF_POST_H = 160;
const ROOF_POST_Z = 52; // pystyjen keskilinja keskeltä
const B_W = 70;
const B_Z = 35; // B-lautojen keskilinja
const A_Z = BOARD_W / 2; // A-lautojen keskilinja
const C_W = 45;

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Pohjalautojen määrä syvyydellä `depth` (syvyys on aina 95 mm:n kerrannainen). */
export const trayBoards = (depth: number): number => Math.round(depth / BOARD_W);

/** Lintulauta valitulla kielellä. Kieli vaikuttaa vain teksteihin (birdFeeder.texts.ts). */
export function createBirdFeederModel(lang: Lang = 'fi'): ProjectModel {
  const tx = BIRD_FEEDER_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'bird-feeder',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'outdoor',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 200, max: 400, step: 50, default: 300 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 190, max: 285, step: 95, default: 285, help: tx.params.depthHelp },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 800, max: 1500, step: 100, default: 1200, help: tx.params.heightHelp },
    ],
    build(v) {
      const W = v.width;
      const n = Math.max(2, trayBoards(v.depth));
      const D = n * BOARD_W;
      const H = v.height;
      const trayTop = H + T;
      const roofY = trayTop + ROOF_POST_H;
      const sx = [-1, 1];
      const postX = W / 2 - T - ROOF_POST / 2;
      const shortLen = D - 2 * T;
      const roofTop = roofY + 3 * T;

      const parts: Part[] = [
        {
          id: 'post',
          name: tx.parts.post,
          profileId: '48x48',
          length: H,
          quantity: 1,
          placements: [box(0, H / 2, 0, POST, H, POST)],
        },
        {
          id: 'tray-board',
          name: tx.parts.trayBoard,
          profileId: '22x95',
          length: W,
          quantity: n,
          placements: Array.from({ length: n }, (_, i) => box(0, H + T / 2, -D / 2 + BOARD_W / 2 + i * BOARD_W, W, T, BOARD_W)),
        },
        {
          id: 'edge-long',
          name: tx.parts.edgeLong,
          profileId: '22x45',
          length: W,
          quantity: 2,
          placements: sx.map((s) => box(0, trayTop + STRIP_H / 2, s * (D / 2 - T / 2), W, STRIP_H, T)),
        },
        {
          id: 'edge-short',
          name: tx.parts.edgeShort,
          profileId: '22x45',
          length: shortLen,
          quantity: 2,
          placements: sx.map((s) => box(s * (W / 2 - T / 2), trayTop + STRIP_H / 2, 0, T, STRIP_H, shortLen)),
        },
        {
          id: 'roof-post',
          name: tx.parts.roofPost,
          profileId: '42x42',
          length: ROOF_POST_H,
          quantity: 4,
          placements: sx.flatMap((a) => sx.map((b) => box(a * postX, trayTop + ROOF_POST_H / 2, b * ROOF_POST_Z, ROOF_POST, ROOF_POST_H, ROOF_POST))),
        },
        {
          id: 'roof-a',
          name: tx.parts.roofA,
          profileId: '22x95',
          length: W,
          quantity: 2,
          placements: sx.map((s) => box(0, roofY + T / 2, s * A_Z, W, T, BOARD_W)),
        },
        {
          id: 'roof-b',
          name: tx.parts.roofB,
          profileId: '22x70',
          length: W,
          quantity: 2,
          placements: sx.map((s) => box(0, roofY + T + T / 2, s * B_Z, W, T, B_W)),
        },
        {
          id: 'roof-ridge',
          name: tx.parts.roofRidge,
          profileId: '22x45',
          length: W,
          quantity: 1,
          placements: [box(0, roofY + 2 * T + T / 2, 0, W, T, C_W)],
        },
      ];

      const stripScrews = 2 * (Math.floor(W / 150) + 1) + 2 * (Math.floor(shortLen / 150) + 1);
      const screws40 = stripScrews + 4 + 2 * 3 + 2 * 2;
      const screws50 = n * 2 + 4;

      const ctx: BirdFeederTextCtx = {
        mm: nf, W, D, H, boards: n, shortLen, roofPostH: ROOF_POST_H, height: roofTop, screws40, screws50,
      };
      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-4x40', quantity: screws40, note: tx.notes.screw40(ctx) },
      ];
      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];
      const S = tx.steps;
      const step = (id: keyof typeof S, ids: string[], tools: string[]): BuildStep => ({
        id, title: S[id].title, text: S[id].text(ctx), highlightPartIds: ids, toolIds: tools,
      });
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('tray', ['post', 'tray-board'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('strips', ['edge-long', 'edge-short'], ['tape', 'drill', 'bits']),
        step('roof', ['roof-post', 'roof-a', 'roof-b', 'roof-ridge'], ['tape', 'level', 'drill', 'bits', 'clamps']),
        step('finish', parts.map((p) => p.id), ['sander', 'level']),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: roofTop, depth: D } };
    },
  };
}

export const birdFeederModel = createBirdFeederModel('fi');
