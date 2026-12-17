import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { OUTDOOR_BENCH_TEXTS, type OutdoorBenchTextCtx } from './outdoorBench.texts';

// Ulkopenkki: raollinen istuin 48×98-laudoista, päätykannattimet ja 48×48-jalat.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, etu = +Z, origo lattiatasossa keskellä):
// - Istuinlaudat 48×98 litteänä pituussuunnassa, aina 4 kpl; rako = (D − 4 × 98) / 3.
// - Päätykannattimet 48×98 pystyssä Z-suunnassa istuinlautojen alla, pituus D + 96.
// - Jalat 48×48 kannattimen ulkopuolella, kannattimen päissä istuimen etu- ja takareunan ulkopuolella.
//   Jalan ulkopinta on istuinlautojen päiden tasalla. Takajalat jatkuvat selkänojaksi, jos se on valittu.
// - Alaorret 48×48 jalkojen välissä pituussuunnassa.
// - Selkänoja: kaksi 28×95-lautaa takajalkojen takapintaan.
// Ruuvit (ruostumaton tai kuumasinkitty): 6×120 istuinlauta → kannatin, 5×80 jalka → kannatin ja alaorsi,
// 4,5×50 selkälauta → takajalka.

export const SLAT_W = 98;
export const SLAT_T = 48;
const SLAT_COUNT = 4;
const LEG = 48;
const BEARER_H = 98;
const BACK_T = 28;
const BACK_W = 95;
export const BACK_H = 330; // selkänoja istuimen yläpinnan yläpuolella
const RAIL_Y = 100; // alaorren alapinta lattiasta

/** Istuinlautojen väli syvyydellä `depth`. */
export const seatGap = (depth: number): number => (depth - SLAT_COUNT * SLAT_W) / (SLAT_COUNT - 1);

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Ulkopenkki valitulla kielellä. Kieli vaikuttaa vain teksteihin (outdoorBench.texts.ts). */
export function createOutdoorBenchModel(lang: Lang = 'fi'): ProjectModel {
  const tx = OUTDOOR_BENCH_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'outdoor-bench',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'outdoor',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 1000, max: 1800, step: 100, default: 1400 },
      { id: 'seatHeight', label: tx.params.seatHeight, unit: 'mm', min: 400, max: 480, step: 10, default: 450 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 410, max: 470, step: 10, default: 440, help: tx.params.depthHelp },
      { id: 'backrest', label: tx.params.backrest, unit: 'kpl', min: 0, max: 1, step: 1, default: 1, help: tx.params.backrestHelp },
    ],
    build(v) {
      const L = v.length;
      const H = v.seatHeight;
      const D = v.depth;
      const back = (v.backrest ?? 1) >= 1;
      const b = back ? 1 : 0;
      const gap = seatGap(D);
      const zo = (BACK_T / 2) * b; // keskitys: selkälaudat työntyvät taakse
      const legX = L / 2 - LEG / 2;
      const legZ = D / 2 + LEG / 2;
      const bearerLen = D + 2 * LEG;
      const bearerX = L / 2 - LEG - LEG / 2;
      const railLen = L - 2 * LEG;
      const rearLegLen = H + (back ? BACK_H : 0);
      const sx = [-1, 1];

      const parts: Part[] = [];
      parts.push({
        id: 'seat-slat',
        name: tx.parts.seatSlat,
        profileId: '48x98',
        length: L,
        quantity: SLAT_COUNT,
        placements: Array.from({ length: SLAT_COUNT }, (_, i) =>
          box(0, H - SLAT_T / 2, -D / 2 + SLAT_W / 2 + i * (SLAT_W + gap) + zo, L, SLAT_T, SLAT_W),
        ),
      });
      parts.push({
        id: 'bearer',
        name: tx.parts.bearer,
        profileId: '48x98',
        length: bearerLen,
        quantity: 2,
        placements: sx.map((s) => box(s * bearerX, H - SLAT_T - BEARER_H / 2, zo, LEG, BEARER_H, bearerLen)),
      });
      parts.push({
        id: 'front-leg',
        name: tx.parts.frontLeg,
        profileId: '48x48',
        length: H,
        quantity: 2,
        placements: sx.map((s) => box(s * legX, H / 2, legZ + zo, LEG, H, LEG)),
      });
      parts.push({
        id: 'rear-leg',
        name: tx.parts.rearLeg,
        profileId: '48x48',
        length: rearLegLen,
        quantity: 2,
        placements: sx.map((s) => box(s * legX, rearLegLen / 2, -legZ + zo, LEG, rearLegLen, LEG)),
      });
      parts.push({
        id: 'lower-rail',
        name: tx.parts.lowerRail,
        profileId: '48x48',
        length: railLen,
        quantity: 2,
        placements: [-1, 1].map((s) => box(0, RAIL_Y + LEG / 2, s * legZ + zo, railLen, LEG, LEG)),
      });
      if (back) {
        parts.push({
          id: 'back-slat',
          name: tx.parts.backSlat,
          profileId: '28x95',
          length: L,
          quantity: 2,
          placements: [H + 100, H + BACK_H - BACK_W].map((y) =>
            box(0, y + BACK_W / 2, -legZ - LEG / 2 - BACK_T / 2 + zo, L, BACK_W, BACK_T),
          ),
        });
      }

      const crossScrews = SLAT_COUNT * 2 * 2;
      const screws80 = 4 * 3 + 2 * 2 * 2;
      const backScrews = back ? 2 * 2 * 2 : 0;
      const depthTotal = D + 2 * LEG + (back ? BACK_T : 0);
      const height = H + (back ? BACK_H : 0);

      const ctx: OutdoorBenchTextCtx = {
        mm: nf, L, H, D, gap, back, bearerLen, railLen, rearLegLen, railY: RAIL_Y,
        legSize: LEG, crossScrews, screws80, backScrews, backHeight: BACK_H, depthTotal, height,
      };
      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-6x120', quantity: crossScrews, note: tx.notes.screw120(ctx) },
        { fastenerId: 'screw-5x80', quantity: screws80, note: tx.notes.screw80(ctx) },
      ];
      if (back) fasteners.push({ fastenerId: 'screw-4.5x50', quantity: backScrews, note: tx.notes.screw50(ctx) });

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];
      const S = tx.steps;
      const step = (id: keyof typeof S, ids: string[], tools: string[]): BuildStep => ({
        id, title: S[id].title, text: S[id].text(ctx), highlightPartIds: ids, toolIds: tools,
      });
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('frames', ['front-leg', 'rear-leg', 'bearer'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('rails', ['lower-rail'], ['tape', 'level', 'drill', 'bits', 'clamps']),
        step('seat', ['seat-slat'], ['tape', 'pencil', 'drill', 'bits']),
      ];
      if (back) steps.push(step('back', ['back-slat'], ['tape', 'level', 'drill', 'bits', 'clamps']));
      steps.push(step('finish', parts.map((p) => p.id), ['sander', 'level']));

      return { parts, fasteners, toolIds, steps, overall: { width: L, height, depth: depthTotal } };
    },
  };
}

export const outdoorBenchModel = createOutdoorBenchModel('fi');
