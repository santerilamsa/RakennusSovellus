import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { profileById, type LumberProfile } from '../core/materials';
import { formatters, type Lang } from '../i18n/lang';
import { CHAIR_TEXTS, type ChairTextCtx } from './chair.texts';

// Perustuoli: selkänojallinen puutuoli pelkin suorin sahauksin.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, etureuna z = +syvyys/2):
// - Jalat 42×42 nurkissa. Takajalat ulottuvat lattiasta selkänojan yläreunaan, etujalat istuinlautojen
//   alapintaan asti.
// - Istuinkehys 22×95: sivurungot etu- ja takajalan väliin, etu- ja takarunko jalkaparien väliin.
//   Rungot ovat jalkojen ulkopinnan tasalla ja niiden yläreuna jalkojen (etujalkojen yläpään) tasalla.
// - Istuinlaudat 22×95 sivulta sivulle koko leveydelle, takajalkojen etupinnasta eteen. Takimmainen
//   lauta halkaistaan jäljelle jäävän syvyyden levyiseksi (22×95 tai 22×120).
// - Selkänoja: 1–2 vaakalautaa 22×95 takajalkojen väliin jalkojen etupinnan tasalle, ylin lauta
//   takajalkojen yläpään tasalla.
// - Alavälirimat 22×70: sivurimat etu- ja takajalan väliin ulkopinnan tasalle ja takarima takajalkojen
//   väliin hieman korkeammalle, jotta ruuvit eivät osu toisiinsa.
// Ruuvit: 5×80 jalan (42) läpi rungon / riman / selkälaudan päähän → 38 mm puuhun, osat ≥ 296 mm
// pitkiä. 4,5×50 istuinlaudan (22) läpi rungon yläsyrjään (95) tai etujalan päähän → 28 mm.

const LEG = 42; // jalat 42×42
const T = 22; // lautojen paksuus
const APRON_H = 95; // istuinkehys 22×95
const BOARD_W = 95; // istuinlaudat ja selkälaudat 22×95
const STRETCHER_H = 70; // alavälirimat 22×70
const SEAT_GAP = 5; // rako istuinlautojen välissä
const SIDE_STRETCHER_Y = 100; // sivurimojen alareuna lattiasta
const BACK_STRETCHER_Y = 180; // takariman alareuna lattiasta
const LOWER_SLAT_Y = 120; // alemman selkälaudan alareuna istuimen yläpinnasta
const TWO_SLATS_MIN = 340; // tästä selkänojan korkeudesta alkaen kaksi selkälautaa
const MAX_REAR_W = 120; // takimmainen istuinlauta enintään 22×120 leveä

/** Kapein profiili (22×95 tai 22×120), josta saa vähintään `width` mm leveän takalaudan. */
export function rearBoardProfileFor(width: number): LumberProfile {
  return profileById(width <= BOARD_W ? '22x95' : '22x120')!;
}

/**
 * Istuinlautojen jako: täysleveitä 22×95-lautoja edestä alkaen 5 mm raoin, ja takimmainen lauta
 * halkaistaan jäljelle jäävän syvyyden levyiseksi (enintään 120 mm).
 */
export function seatLayout(seatDepth: number): { fullBoards: number; rearWidth: number } {
  const fullBoards = Math.max(1, Math.ceil((seatDepth - MAX_REAR_W) / (BOARD_W + SEAT_GAP)));
  return { fullBoards, rearWidth: seatDepth - fullBoards * (BOARD_W + SEAT_GAP) };
}

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Perustuoli valitulla kielellä. Kieli vaikuttaa vain teksteihin (chair.texts.ts): laskenta on sama,
 * joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createChairModel(lang: Lang = 'fi'): ProjectModel {
  const tx = CHAIR_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'chair',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'furniture',
    params: [
      { id: 'seatHeight', label: tx.params.seatHeight, unit: 'mm', min: 400, max: 480, step: 5, default: 450 },
      { id: 'seatWidth', label: tx.params.seatWidth, unit: 'mm', min: 380, max: 500, step: 10, default: 420 },
      { id: 'seatDepth', label: tx.params.seatDepth, unit: 'mm', min: 380, max: 460, step: 10, default: 420 },
      {
        id: 'backHeight',
        label: tx.params.backHeight,
        unit: 'mm',
        min: 300,
        max: 450,
        step: 10,
        default: 380,
        help: tx.params.backHeightHelp,
      },
    ],
    build(v) {
      const Hs = v.seatHeight;
      const W = v.seatWidth;
      const D = v.seatDepth;
      const B = v.backHeight;
      const H = Hs + B;

      const front = D / 2;
      const back = -D / 2;
      const legX = W / 2 - LEG / 2;
      const crossLen = W - 2 * LEG; // jalkaparien väli
      const sideLen = D - 2 * LEG; // etu- ja takajalan väli
      const apronTop = Hs - T; // istuinlautojen alapinta = runkojen ja etujalkojen yläpää
      const apronY = apronTop - APRON_H / 2;
      const outerX = W / 2 - T / 2; // ulkopinnan tasalla olevan 22 mm osan keskikohta

      const parts: Part[] = [];

      // --- Jalat ---
      parts.push({
        id: 'back-leg',
        name: tx.parts.backLeg,
        profileId: '42x42',
        length: H,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * legX, H / 2, back + LEG / 2, LEG, H, LEG)),
      });
      parts.push({
        id: 'front-leg',
        name: tx.parts.frontLeg,
        profileId: '42x42',
        length: apronTop,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * legX, apronTop / 2, front - LEG / 2, LEG, apronTop, LEG)),
      });

      // --- Istuinkehys ---
      parts.push({
        id: 'side-apron',
        name: tx.parts.sideApron,
        profileId: '22x95',
        length: sideLen,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * outerX, apronY, 0, T, APRON_H, sideLen)),
      });
      parts.push({
        id: 'cross-apron',
        name: tx.parts.crossApron,
        profileId: '22x95',
        length: crossLen,
        quantity: 2,
        placements: [front - T / 2, back + T / 2].map((z) => box(0, apronY, z, crossLen, APRON_H, T)),
      });

      // --- Alavälirimat ---
      parts.push({
        id: 'side-stretcher',
        name: tx.parts.sideStretcher,
        profileId: '22x70',
        length: sideLen,
        quantity: 2,
        placements: [-1, 1].map((s) =>
          box(s * outerX, SIDE_STRETCHER_Y + STRETCHER_H / 2, 0, T, STRETCHER_H, sideLen),
        ),
      });
      parts.push({
        id: 'back-stretcher',
        name: tx.parts.backStretcher,
        profileId: '22x70',
        length: crossLen,
        quantity: 1,
        placements: [box(0, BACK_STRETCHER_Y + STRETCHER_H / 2, back + T / 2, crossLen, STRETCHER_H, T)],
      });

      // --- Selkänoja: takajalkojen väliin jalkojen etupinnan tasalle ---
      const backSlats = B >= TWO_SLATS_MIN ? 2 : 1;
      const slatBottoms = [H - BOARD_W, ...(backSlats === 2 ? [Hs + LOWER_SLAT_Y] : [])];
      const slatZ = back + LEG - T / 2;
      parts.push({
        id: 'back-slat',
        name: tx.parts.backSlat,
        profileId: '22x95',
        length: crossLen,
        quantity: backSlats,
        placements: slatBottoms.map((y) => box(0, y + BOARD_W / 2, slatZ, crossLen, BOARD_W, T)),
      });

      // --- Istuin: täysleveät laudat edestä, takimmainen halkaistu lauta takajalkojen etupintaa vasten ---
      const seatZoneDepth = D - LEG;
      const { fullBoards, rearWidth } = seatLayout(seatZoneDepth);
      const rearProfile = rearBoardProfileFor(rearWidth);
      const rearRipped = rearProfile.width > rearWidth;
      const seatY = Hs - T / 2;
      parts.push({
        id: 'seat-board',
        name: tx.parts.seatBoard,
        profileId: '22x95',
        length: W,
        quantity: fullBoards,
        placements: Array.from({ length: fullBoards }, (_, i) =>
          box(0, seatY, front - BOARD_W / 2 - i * (BOARD_W + SEAT_GAP), W, T, BOARD_W),
        ),
      });
      parts.push({
        id: 'seat-board-rear',
        name: tx.parts.seatBoardRear(rearRipped ? nf(rearWidth) : undefined),
        profileId: rearProfile.id,
        length: W,
        quantity: 1,
        placements: [box(0, seatY, back + LEG + rearWidth / 2, W, T, rearWidth)],
      });

      // --- Kiinnikkeet ---
      // 5×80 jalkojen läpi: 4 runkoa × 2 päätä × 2, alavälirimat 3 × 2 päätä × 2, selkälaudat 2 / pää.
      const apronScrews = 4 * 2 * 2;
      const stretcherScrews = 3 * 2 * 2;
      const slatScrews = backSlats * 2 * 2;
      const screws80 = apronScrews + stretcherScrews + slatScrews;
      // 4,5×50 istuinlaudat: 2 / pää, etummainen lisäksi 2 eturunkoon; kapea takalauta 1 / pää.
      const rearPerEnd = rearWidth >= 60 ? 2 : 1;
      const seatScrews = fullBoards * 4 + 2 + rearPerEnd * 2;

      const ctx: ChairTextCtx = {
        mm: nf,
        W,
        D,
        Hs,
        B,
        H,
        leg: LEG,
        frontLegLen: apronTop,
        crossLen,
        sideLen,
        apronH: APRON_H,
        apronTop,
        apronBottom: apronTop - APRON_H,
        sideStretcherBottom: SIDE_STRETCHER_Y,
        sideStretcherTop: SIDE_STRETCHER_Y + STRETCHER_H,
        backStretcherBottom: BACK_STRETCHER_Y,
        backStretcherTop: BACK_STRETCHER_Y + STRETCHER_H,
        backSlats,
        upperSlatBottom: H - BOARD_W,
        lowerSlatBottom: Hs + LOWER_SLAT_Y,
        lowerSlatTop: Hs + LOWER_SLAT_Y + BOARD_W,
        fullBoards,
        seatGap: SEAT_GAP,
        rearWidth,
        rearProfile: rearProfile.label,
        rearRipped,
        rearPerEnd,
        screws80,
        seatScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: screws80, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: seatScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = [
        'tape',
        'square',
        'pencil',
        'circular-saw',
        'miter-saw',
        'drill',
        'bits',
        'clamps',
        'sander',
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
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['back-leg', 'front-leg'], ['tape', 'square', 'pencil', 'drill'], []),
        step('sides', ['back-leg', 'front-leg', 'side-apron', 'side-stretcher'], ['drill', 'bits', 'clamps', 'square']),
        step('frame', ['cross-apron', 'back-stretcher'], ['drill', 'bits', 'clamps', 'square', 'tape']),
        step('back', ['back-slat'], ['drill', 'bits', 'clamps', 'tape']),
        step('seat', ['seat-board', 'seat-board-rear'], ['drill', 'bits', 'tape', 'pencil']),
        step('finish', parts.map((p) => p.id), ['sander']),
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

/** Suomenkielinen perustuoli (testit). */
export const chairModel = createChairModel('fi');
