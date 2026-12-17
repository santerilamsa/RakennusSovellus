import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { boardCenters, boardLayout } from './boardLayout';
import { TOOL_BOARD_TEXTS, type ToolBoardTextCtx } from './toolBoard.texts';

// Työkalutaulu: seinälle kiinnitettävä tausta lautoja, kiinnityspuilla ja kahdella työkalulistalla.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, seinä on pinnalla
// z = −syvyys/2; alareuna on y = 0):
// - 2 (leveällä taululla 3) pystysuoraa kiinnityspuuta 48×48 seinää vasten, koko korkeudelle.
// - Taustalaudat 22 mm vaakaan koko leveydelle kiinnityspuiden edessä, pienin raoin.
// - 2 työkalulistaa 22×95 taustalautojen edessä vaakaan: vasaroille, ruuvimeisseleille jne.
// Ruuvit: 4×40 taustalauta (22) → 18 mm kiinnityspuuhun (48); 4,5×50 taustalaudan (22) läpi listan (95)
// reunaan → 28 mm; seinään 6×120 laudan (22) ja kiinnityspuun (48) läpi → 50 mm seinään tulpan kanssa.

const CLEAT = 48; // kiinnityspuun koko (48×48)
const BOARD_T = 22; // taustalaudan ja listan paksuus
const LEDGE_W = 95; // listan leveys (syvyyssuunnassa)
const CLEAT_INSET = 100; // kiinnityspuun keskilinja taulun reunasta
const WIDE_FROM = 1100; // tätä leveämmässä taulussa kolme kiinnityspuuta
const WALL_SCREW_INSET = 100; // seinäruuvien etäisyys ylä- ja alareunasta
const DEPTH = CLEAT + BOARD_T + LEDGE_W;

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Listojen alareunat (lattiasta) taulun korkeudella `height`: 35 % ja 70 %, 10 mm:n tarkkuudella. */
export function ledgeBottoms(height: number): number[] {
  return [0.35, 0.7].map((f) => Math.round((f * height) / 10) * 10);
}

/**
 * Työkalutaulu valitulla kielellä. Kieli vaikuttaa vain teksteihin (toolBoard.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createToolBoardModel(lang: Lang = 'fi'): ProjectModel {
  const tx = TOOL_BOARD_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'tool-board',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'workshop',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 600, max: 1500, step: 10, default: 900 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 500, max: 1200, step: 10, default: 700 },
    ],
    build(v) {
      const W = v.width;
      const H = v.height;

      const cleats = W > WIDE_FROM ? 3 : 2;
      const cleatXs = cleats === 3 ? [-(W / 2 - CLEAT_INSET), 0, W / 2 - CLEAT_INSET] : [-(W / 2 - CLEAT_INSET), W / 2 - CLEAT_INSET];
      const boards = boardLayout(H);
      const boardYs = boardCenters(boards);
      const ledgeYs = ledgeBottoms(H);

      const wallZ = -DEPTH / 2;
      const cleatZ = wallZ + CLEAT / 2;
      const boardZ = wallZ + CLEAT + BOARD_T / 2;
      const ledgeZ = wallZ + CLEAT + BOARD_T + LEDGE_W / 2;

      const parts: Part[] = [
        {
          id: 'cleat',
          name: tx.parts.cleat,
          profileId: '48x48',
          length: H,
          quantity: cleats,
          placements: cleatXs.map((x) => box(x, H / 2, cleatZ, CLEAT, H, CLEAT)),
        },
        {
          id: 'back-board',
          name: tx.parts.backBoard,
          profileId: `22x${boards.width}`,
          length: W,
          quantity: boards.count,
          placements: boardYs.map((y) => box(0, y, boardZ, W, boards.width, BOARD_T)),
        },
        {
          id: 'ledge',
          name: tx.parts.ledge,
          profileId: '22x95',
          length: W,
          quantity: 2,
          placements: ledgeYs.map((y) => box(0, y + BOARD_T / 2, ledgeZ, W, BOARD_T, LEDGE_W)),
        },
      ];

      const boardScrews = boards.count * cleats * 2;
      const ledgeScrews = 2 * (Math.ceil(W / 250) + 1);
      const wallScrews = cleats * 2;

      const ctx: ToolBoardTextCtx = {
        mm: nf,
        W,
        H,
        depth: DEPTH,
        cleats,
        cleatInset: CLEAT_INSET,
        boards: boards.count,
        boardWidth: boards.width,
        boardGap: boards.gap,
        ledgeBottoms: ledgeYs,
        boardScrews,
        ledgeScrews,
        wallScrews,
        wallScrewInset: WALL_SCREW_INSET,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4x40', quantity: boardScrews, note: tx.notes.screw40(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: ledgeScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-6x120', quantity: wallScrews, note: tx.notes.screw120(ctx) },
        { fastenerId: 'wall-plug-8', quantity: wallScrews, note: tx.notes.wallPlug },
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
      const all = ['cleat', 'back-board', 'ledge'];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['cleat'], ['tape', 'square', 'pencil'], []),
        step('boards', ['cleat', 'back-board'], ['drill', 'bits', 'clamps', 'tape', 'square']),
        step('ledges', ['ledge'], ['drill', 'bits', 'tape', 'level']),
        step('finish', all, ['sander'], []),
        step('mount', ['cleat', 'back-board'], ['level', 'tape', 'pencil', 'drill', 'bits'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: H, depth: DEPTH } };
    },
  };
}

/** Suomenkielinen työkalutaulu (testit). */
export const toolBoardModel = createToolBoardModel('fi');
