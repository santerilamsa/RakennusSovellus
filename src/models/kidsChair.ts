import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { KIDS_CHAIR_TEXTS, type KidsChairTextCtx } from './kidsChair.texts';

// Lasten tuoli: neliömäinen jalkarunko, lautaistuin ja matala selkänoja.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, selkänoja takana z = −syvyys/2):
// - Etujalat 42×42 istuimen alle (pituus = istuinkorkeus − 22), takajalat 42×42 jatkuvat selkänojan
//   tolpiksi (pituus = istuinkorkeus + BACK).
// - Jalkojen välissä istuimen alla nelikulmainen vyö 22×70: sivuvyöt (Z) ja etu- ja takavyö (X).
// - Istuin: SEAT_BOARDS kpl 22×95-lautaa X-suunnassa tiiviisti, syvyys = 3 × 95 mm. Takimmainen lauta on
//   lyhyempi ja mahtuu takajalkojen väliin.
// - Selkänoja: kaksi poikkilautaa 22×70 takajalkojen välissä, alempi suoraan istuimen päällä.
// Ruuvit: 5×80 jalan (42) läpi vyön tai laudan päätyyn → 38 mm; 4,5×50 istuinlauta (22) → 28 mm vyön (70) yläsyrjään.

const T = 22; // lautojen paksuus
const LEG = 42; // jalat 42×42
const APRON_H = 70; // vyön ja selkänojalaudan leveys
const BOARD = 95; // istuinlaudan leveys
const SEAT_BOARDS = 3;
const BACK = 220; // takajalan nousu istuimen yläpinnan yli
const BACK_RAIL_Y = [0, 110]; // selkänojalautojen alareuna istuimen yläpinnasta

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Istuimen syvyys. */
export const KIDS_CHAIR_DEPTH = SEAT_BOARDS * BOARD;

/**
 * Lasten tuoli valitulla kielellä. Kieli vaikuttaa vain teksteihin (kidsChair.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createKidsChairModel(lang: Lang = 'fi'): ProjectModel {
  const tx = KIDS_CHAIR_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'kids-chair',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'kids',
    params: [
      { id: 'seatHeight', label: tx.params.seatHeight, unit: 'mm', min: 250, max: 350, step: 10, default: 300, help: tx.params.seatHeightHelp },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 250, max: 400, step: 10, default: 300 },
    ],
    build(v) {
      const H = v.seatHeight;
      const W = v.width;
      const D = KIDS_CHAIR_DEPTH;
      const frontLen = H - T;
      const backLen = H + BACK;
      const legX = W / 2 - LEG / 2;
      const legZ = D / 2 - LEG / 2;
      const apronY = H - T - APRON_H / 2;
      const sideLen = D - 2 * LEG; // sivuvyö etu- ja takajalan välissä
      const innerW = W - 2 * LEG; // etu- ja takavyö, takaseinälauta ja selkänojalaudat

      const seatPlacements = Array.from({ length: SEAT_BOARDS }, (_, i) => {
        const z = D / 2 - BOARD / 2 - i * BOARD;
        return i < SEAT_BOARDS - 1 ? box(0, H - T / 2, z, W, T, BOARD) : box(0, H - T / 2, z, innerW, T, BOARD);
      });

      const parts: Part[] = [
        { id: 'front-leg', name: tx.parts.frontLeg, profileId: '42x42', length: frontLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, frontLen / 2, legZ, LEG, frontLen, LEG)) },
        { id: 'back-leg', name: tx.parts.backLeg, profileId: '42x42', length: backLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, backLen / 2, -legZ, LEG, backLen, LEG)) },
        { id: 'side-apron', name: tx.parts.sideApron, profileId: '22x70', length: sideLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, apronY, 0, T, APRON_H, sideLen)) },
        { id: 'cross-apron', name: tx.parts.crossApron, profileId: '22x70', length: innerW, quantity: 2, placements: [-1, 1].map((s) => box(0, apronY, s * legZ, innerW, APRON_H, T)) },
        { id: 'seat-board', name: tx.parts.seat, profileId: '22x95', length: W, quantity: SEAT_BOARDS - 1, placements: seatPlacements.slice(0, SEAT_BOARDS - 1) },
        { id: 'seat-rear', name: tx.parts.seatRear, profileId: '22x95', length: innerW, quantity: 1, placements: seatPlacements.slice(SEAT_BOARDS - 1) },
        {
          id: 'back-rail',
          name: tx.parts.backRail,
          profileId: '22x70',
          length: innerW,
          quantity: BACK_RAIL_Y.length,
          placements: BACK_RAIL_Y.map((dy) => box(0, H + dy + APRON_H / 2, -legZ, innerW, APRON_H, T)),
        },
      ];

      const frameScrews = (4 + 4 + BACK_RAIL_Y.length * 2) * 2; // 8 vyöliitosta + 4 selkänojalaudan päätyä, 2 ruuvia kutakin
      const seatScrews = SEAT_BOARDS * 4;
      const ctx: KidsChairTextCtx = {
        mm: nf,
        H,
        W,
        D,
        frontLen,
        backLen,
        sideLen,
        innerW,
        total: backLen,
        frameScrews,
        seatScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: frameScrews, note: tx.notes.frame(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: seatScrews, note: tx.notes.seat(ctx) },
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
        step('sides', ['front-leg', 'back-leg', 'side-apron'], ['drill', 'bits', 'square', 'clamps']),
        step('join', ['cross-apron', 'back-rail'], ['drill', 'bits', 'square', 'clamps']),
        step('seat', ['seat-board', 'seat-rear'], ['drill', 'bits', 'tape']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: backLen, depth: D } };
    },
  };
}

/** Suomenkielinen lasten tuoli (testit). */
export const kidsChairModel = createKidsChairModel('fi');
