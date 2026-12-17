import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { TOY_BOX_TEXTS, type ToyBoxTextCtx } from './toyBox.texts';
import { bestBoardRows } from './storageChest';

// Lelulaatikko: avoin laatikko ja IRTONAINEN kansi (ei saranoita, joten kansi ei pamahda sormille eikä lapsi jää sen alle).
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - Pohja: 22 mm:n laudat pituussuunnassa, tiiviisti, koko ulkomitan kokoisena (lattiatasosta y = 0…22).
// - Kulmapystyt 42×42 seinälautojen sisäkulmissa pohjan päällä, korkeus = seinän korkeus.
// - Seinälaudat 22×145 pinottuina: pitkät sivut koko pituudelta, päädyt niiden välissä.
// - Kansi: 22 mm:n laudat pituussuunnassa tiiviisti seinien päällä, ulkoreunat seinien tasalla.
//   Kannen alla kaksi sovitusrimaa 22×45 (Z-suunnassa) seinien sisäpuolella CLEARANCE mm välyksellä:
//   ne pitävät kannen paikallaan mutta kansi nousee suoraan ylös.
// Ruuvit: 4,5×50 seinälaudan (22) läpi pystyyn → 28 mm < 42; 4×40 pohja- ja kansilaudan (22) läpi → 18 mm.

const T = 22; // lautojen paksuus
const BOARD = 145; // seinälaudan leveys
const POST = 42; // kulmapystyt 42×42
const CLEAT_H = 45; // sovitusriman korkeus 22×45
const CLEARANCE = 3; // sovitusriman välys seinään

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Lelulaatikko valitulla kielellä. Kieli vaikuttaa vain teksteihin (toyBox.texts.ts). */
export function createToyBoxModel(lang: Lang = 'fi'): ProjectModel {
  const tx = TOY_BOX_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'toy-box',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'kids',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 600, max: 1000, step: 50, default: 800 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 350, max: 500, step: 50, default: 400 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 290, max: 580, step: 145, default: 435, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const D = v.depth;
      const levels = Math.round(v.height / BOARD);
      const Hw = levels * BOARD; // seinän korkeus
      const top = T + Hw; // seinien yläreuna
      const total = top + T;
      const endLen = D - 2 * T;
      const cleatLen = D - 2 * (T + POST) - 2 * CLEARANCE;

      const floor = bestBoardRows(D);
      const lid = bestBoardRows(D);
      const rowPlacements = (rows: number[], y: number): Box[] => {
        let z0 = -D / 2;
        return rows.map((w) => {
          const z = z0 + w / 2;
          z0 += w;
          return box(0, y, z, L, T, w);
        });
      };

      const px = L / 2 - T - POST / 2;
      const pz = D / 2 - T - POST / 2;
      const levelY = (j: number) => T + BOARD / 2 + j * BOARD;
      const cleatX = L / 2 - T - CLEARANCE - T / 2;

      const parts: Part[] = [
        { id: 'floor-board', name: tx.parts.floor, profileId: floor.profile.id, length: L, quantity: floor.rows.length, placements: rowPlacements(floor.rows, T / 2) },
        {
          id: 'post',
          name: tx.parts.post,
          profileId: '42x42',
          length: Hw,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * px, T + Hw / 2, sz * pz, POST, Hw, POST))),
        },
        {
          id: 'wall-long',
          name: tx.parts.wallLong,
          profileId: '22x145',
          length: L,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) => [-1, 1].map((s) => box(0, levelY(j), s * (D / 2 - T / 2), L, BOARD, T))).flat(),
        },
        {
          id: 'wall-end',
          name: tx.parts.wallEnd,
          profileId: '22x145',
          length: endLen,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) => [-1, 1].map((s) => box(s * (L / 2 - T / 2), levelY(j), 0, T, BOARD, endLen))).flat(),
        },
        { id: 'lid-board', name: tx.parts.lid, profileId: lid.profile.id, length: L, quantity: lid.rows.length, placements: rowPlacements(lid.rows, top + T / 2) },
        {
          id: 'lid-cleat',
          name: tx.parts.cleat,
          profileId: '22x45',
          length: cleatLen,
          quantity: 2,
          placements: [-1, 1].map((s) => box(s * cleatX, top - CLEAT_H / 2, 0, T, CLEAT_H, cleatLen)),
        },
      ];

      const frameScrews = levels * 2 * 2 * 2 * 2; // 2 sivua × 2 pystyä × 2 ruuvia, pitkät ja päädyt
      const floorScrews = floor.rows.length * 4;
      const lidScrews = lid.rows.length * 4;
      const ctx: ToyBoxTextCtx = {
        mm: nf,
        L,
        D,
        Hw,
        total,
        levels,
        endLen,
        cleatLen,
        floorBoards: floor.rows.length,
        lidBoards: lid.rows.length,
        floorProfile: floor.profile.label,
        frameScrews,
        smallScrews: floorScrews + lidScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: frameScrews, note: tx.notes.frame(ctx) },
        { fastenerId: 'screw-4x40', quantity: floorScrews + lidScrews, note: tx.notes.small(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'sander'];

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
        step('walls', ['floor-board', 'post', 'wall-long', 'wall-end'], ['drill', 'bits', 'square', 'tape']),
        step('lid', ['lid-board', 'lid-cleat'], ['drill', 'bits', 'tape']),
        step('safety', ['lid-board', 'lid-cleat', 'wall-long', 'wall-end'], ['sander']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: total, depth: D } };
    },
  };
}

/** Suomenkielinen lelulaatikko (testit). */
export const toyBoxModel = createToyBoxModel('fi');
