import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { FIREWOOD_RACK_TEXTS, type FirewoodRackTextCtx } from './firewoodRack.texts';

// Halkoteline: pohjataso irti maasta, päätytuet 48×48-pystyillä ja valinnainen porrastettu katos.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 4 pystyä 48×48 kulmissa (ulkopinnat pituuden ja syvyyden ulkomittojen tasalla).
// - Pohjakiskot 48×98 pystyssä pituussuunnassa etu- ja takapystyjen välissä, alapinta BASE_Y:ssä (irti maasta).
// - Pohjalaudat 22×95 poikittain kiskojen päällä, rako ilmankiertoon.
// - Päätylaudat 22×95 pystyjen välissä vaakasuorina, estävät pinoa kaatumasta päistä.
// - Katos (valinnainen): päätypalkit 48×48 pystyjen päällä Z-suunnassa, niiden päällä kiskot ja laudat.
//   Box ei tue kallistusta, joten kaltevuus on porrastettu: etupuolen laudat ovat matalammalla
//   (48×48-kiskot) ja takapuolen korkeammalla (48×98-kiskot pystyssä). Vesi valuu etureunaa kohti.

const POST = 48;
const BASE_Y = 100; // pohjakiskon alapinta lattiasta
const RAIL_H = 98;
const FLOOR_T = 22;
const BOARD_W = 95;
const MIN_GAP = 10;
const END_FIRST = 260; // ensimmäisen päätylaudan alapinta
const END_PITCH = 200;
const ROOF_W = 145; // kattolaudan leveys
const ROOF_T = 22;
const ROOF_OVER = 60; // katon vähimmäisulkonema syvyyssuunnassa
const ROOF_OVER_X = 60; // ulkonema pituussuunnassa molemmissa päissä

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Päätylautojen määrä pystyjen korkeudella `height`. */
export const endBoardCount = (height: number): number => Math.floor((height - END_FIRST - BOARD_W) / END_PITCH) + 1;

/** Pohjalautojen määrä ja väli, kun `span` täytetään reunasta reunaan. */
export function floorLayout(span: number): { count: number; gap: number } {
  const count = Math.floor((span + MIN_GAP) / (BOARD_W + MIN_GAP));
  return { count, gap: (span - count * BOARD_W) / (count - 1) };
}

/** Kattolautoja per puoli (etu / taka). */
export const roofBoardsPerSide = (depth: number): number => Math.ceil((depth / 2 + ROOF_OVER) / ROOF_W);

/** Halkoteline valitulla kielellä. Kieli vaikuttaa vain teksteihin (firewoodRack.texts.ts). */
export function createFirewoodRackModel(lang: Lang = 'fi'): ProjectModel {
  const tx = FIREWOOD_RACK_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'firewood-rack',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'outdoor',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 800, max: 2000, step: 100, default: 1200 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 1000, max: 1800, step: 100, default: 1200, help: tx.params.heightHelp },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 300, max: 600, step: 50, default: 400, help: tx.params.depthHelp },
      { id: 'roof', label: tx.params.roof, unit: 'kpl', min: 0, max: 1, step: 1, default: 1, help: tx.params.roofHelp },
    ],
    build(v) {
      const L = v.length;
      const H = v.height;
      const D = v.depth;
      const roof = (v.roof ?? 1) >= 1;
      const px = L / 2 - POST / 2;
      const pz = D / 2 - POST / 2;
      const railLen = L - 2 * POST;
      const floorSpan = railLen;
      const fl = floorLayout(floorSpan);
      const endCount = endBoardCount(H);
      const endLen = D - 2 * POST;
      const m = roofBoardsPerSide(D);
      const roofDepth = 2 * m * ROOF_W;
      const roofLen = L + 2 * ROOF_OVER_X;
      const roofLowY = H + POST; // kiskojen alapinta
      const floorTop = BASE_Y + RAIL_H + FLOOR_T;

      const parts: Part[] = [];
      const sx = [-1, 1];
      parts.push({
        id: 'post',
        name: tx.parts.post,
        profileId: '48x48',
        length: H,
        quantity: 4,
        placements: sx.flatMap((a) => sx.map((b) => box(a * px, H / 2, b * pz, POST, H, POST))),
      });
      parts.push({
        id: 'base-rail',
        name: tx.parts.baseRail,
        profileId: '48x98',
        length: railLen,
        quantity: 2,
        placements: sx.map((s) => box(0, BASE_Y + RAIL_H / 2, s * pz, railLen, RAIL_H, POST)),
      });
      parts.push({
        id: 'floor-board',
        name: tx.parts.floorBoard,
        profileId: '22x95',
        length: D,
        quantity: fl.count,
        placements: Array.from({ length: fl.count }, (_, i) =>
          box(-floorSpan / 2 + BOARD_W / 2 + i * (BOARD_W + fl.gap), floorTop - FLOOR_T / 2, 0, BOARD_W, FLOOR_T, D),
        ),
      });
      parts.push({
        id: 'end-board',
        name: tx.parts.endBoard,
        profileId: '22x95',
        length: endLen,
        quantity: endCount * 2,
        placements: sx.flatMap((s) =>
          Array.from({ length: endCount }, (_, i) =>
            box(s * (L / 2 - FLOOR_T / 2), END_FIRST + i * END_PITCH + BOARD_W / 2, 0, FLOOR_T, BOARD_W, endLen),
          ),
        ),
      });

      let roofBoardScrews = 0;
      if (roof) {
        const zc = (j: number) => ROOF_W / 2 + j * ROOF_W;
        const js = Array.from({ length: m }, (_, j) => j);
        parts.push({
          id: 'roof-beam',
          name: tx.parts.roofBeam,
          profileId: '48x48',
          length: roofDepth,
          quantity: 2,
          placements: sx.map((s) => box(s * px, H + POST / 2, 0, POST, POST, roofDepth)),
        });
        parts.push({
          id: 'roof-rail-low',
          name: tx.parts.roofRailLow,
          profileId: '48x48',
          length: L,
          quantity: m,
          placements: js.map((j) => box(0, roofLowY + POST / 2, zc(j), L, POST, POST)),
        });
        parts.push({
          id: 'roof-rail-high',
          name: tx.parts.roofRailHigh,
          profileId: '48x98',
          length: L,
          quantity: m,
          placements: js.map((j) => box(0, roofLowY + RAIL_H / 2, -zc(j), L, RAIL_H, POST)),
        });
        parts.push({
          id: 'roof-board-front',
          name: tx.parts.roofBoardFront,
          profileId: '22x145',
          length: roofLen,
          quantity: m,
          placements: js.map((j) => box(0, roofLowY + POST + ROOF_T / 2, zc(j), roofLen, ROOF_T, ROOF_W)),
        });
        parts.push({
          id: 'roof-board-back',
          name: tx.parts.roofBoardBack,
          profileId: '22x145',
          length: roofLen,
          quantity: m,
          placements: js.map((j) => box(0, roofLowY + RAIL_H + ROOF_T / 2, -zc(j), roofLen, ROOF_T, ROOF_W)),
        });
        roofBoardScrews = 2 * m * 2 * (Math.floor(L / 400) + 1);
      }

      const roofHeight = roof ? 2 * POST + RAIL_H + ROOF_T - POST : 0; // katon yläpinta pystyjen yläpäästä
      const height = roof ? H + POST + RAIL_H + ROOF_T : H;
      const width = roof ? roofLen : L;
      const depth = roof ? roofDepth : D;

      const screws80 = 8 + (roof ? 2 * 2 * 2 * m : 0);
      const screws120 = roof ? 4 : 0;
      const screws50 = fl.count * 4 + endCount * 2 * 2 + roofBoardScrews;

      const ctx: FirewoodRackTextCtx = {
        mm: nf, L, H, D, roof, railLen, endLen, endCount, floorBoards: fl.count, floorGap: fl.gap,
        roofBoards: 2 * m, perSide: m, roofLen, roofDepth, height, baseY: BASE_Y, roofHeight,
        screws80, screws120, screws50,
      };
      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: screws80, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw50(ctx) },
      ];
      if (roof) fasteners.push({ fastenerId: 'screw-6x120', quantity: screws120, note: tx.notes.screw120(ctx) });

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];
      const S = tx.steps;
      const step = (id: keyof typeof S, ids: string[], tools: string[]): BuildStep => ({
        id, title: S[id].title, text: S[id].text(ctx), highlightPartIds: ids, toolIds: tools,
      });
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('frame', ['post', 'base-rail'], ['tape', 'square', 'level', 'drill', 'bits', 'clamps']),
        step('floor', ['floor-board'], ['tape', 'pencil', 'drill', 'bits']),
        step('ends', ['end-board'], ['tape', 'level', 'drill', 'bits']),
      ];
      if (roof)
        steps.push(step('roof', ['roof-beam', 'roof-rail-low', 'roof-rail-high', 'roof-board-front', 'roof-board-back'], ['tape', 'square', 'level', 'drill', 'bits', 'clamps']));
      steps.push(step('finish', parts.map((p) => p.id), ['sander', 'level']));

      return { parts, fasteners, toolIds, steps, overall: { width, height, depth } };
    },
  };
}

export const firewoodRackModel = createFirewoodRackModel('fi');
