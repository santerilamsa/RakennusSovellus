import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { PLANTER_TEXTS, type PlanterTextCtx } from './planter.texts';

// Kasvatuslaatikko: avopohjainen laatikko, jonka kulmissa on 48×48-pystyt ja ulkopinnalla pinotut 22×145-laudat.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - Kulmapystyt 48×48 laatikon sisäkulmissa, korkeus = laatikon korkeus.
// - Pitkät sivulaudat 22×145 koko pituudelta pystyjen ulkopuolella, päät sivujen tasalla.
// - Päätylaudat 22×145 pitkien sivulautojen välissä, pystyjen ulkopuolella.
// - Pitkän laatikon (yli LONG_BOX mm) keskelle tulee molemmille pitkille sivuille ylimääräinen tukipysty.
// Ruuvit: 4,5×50 laudan (22) läpi pystyyn → 28 mm pystyn sisään (pysty 48 mm).

const T = 22; // lautojen paksuus
const BOARD = 145; // laudan leveys
const POST = 48; // pystyn koko (48×48)
const LONG_BOX = 1500; // tämän pituisesta laatikosta alkaen sivujen keskelle tulee tukipysty

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Keskitukipystyjen määrä per pitkä sivu. */
export const midPostCount = (length: number): number => (length > LONG_BOX ? 1 : 0);

/**
 * Kasvatuslaatikko valitulla kielellä. Kieli vaikuttaa vain teksteihin (planter.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createPlanterModel(lang: Lang = 'fi'): ProjectModel {
  const tx = PLANTER_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'planter',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'garden',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 800, max: 2400, step: 100, default: 1200 },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 400, max: 1000, step: 50, default: 800 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 290, max: 580, step: 145, default: 435, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const W = v.width;
      const levels = Math.round(v.height / BOARD);
      const H = levels * BOARD;
      const inner = W - 2 * T; // päätylaudan pituus
      const mid = midPostCount(L);

      const px = L / 2 - T - POST / 2;
      const pz = W / 2 - T - POST / 2;
      const postPlacements: Box[] = [
        ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * px, H / 2, sz * pz, POST, H, POST))),
        ...(mid ? [-1, 1].map((sz) => box(0, H / 2, sz * pz, POST, H, POST)) : []),
      ];

      const levelY = (j: number) => BOARD / 2 + j * BOARD;
      const parts: Part[] = [
        {
          id: 'post',
          name: tx.parts.post,
          profileId: '48x48',
          length: H,
          quantity: postPlacements.length,
          placements: postPlacements,
        },
        {
          id: 'side-board',
          name: tx.parts.side,
          profileId: '22x145',
          length: L,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) =>
            [-1, 1].map((sz) => box(0, levelY(j), sz * (W / 2 - T / 2), L, BOARD, T)),
          ).flat(),
        },
        {
          id: 'end-board',
          name: tx.parts.end,
          profileId: '22x145',
          length: inner,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) =>
            [-1, 1].map((sx) => box(sx * (L / 2 - T / 2), levelY(j), 0, T, BOARD, inner)),
          ).flat(),
        },
      ];

      const sideScrews = levels * 2 * (2 + mid) * 2;
      const endScrews = levels * 2 * 2 * 2;
      const screws = sideScrews + endScrews;

      const ctx: PlanterTextCtx = { mm: nf, L, W, H, levels, inner, mid, posts: postPlacements.length, screws, boards: 4 * levels };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws, note: tx.notes.screw(ctx) },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'level'];

      const S = tx.steps;
      const step = (id: keyof typeof S, highlightPartIds: string[], stepToolIds: string[], assemblesPartIds?: string[]): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        ...(assemblesPartIds ? { assemblesPartIds } : {}),
        toolIds: stepToolIds,
      });
      const all = ['post', 'side-board', 'end-board'];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('ends', ['post', 'end-board'], ['drill', 'bits', 'square', 'tape']),
        step('sides', ['side-board'], ['drill', 'bits', 'square', 'level']),
        step('place', all, ['level', 'tape'], []),
        step('fill', all, ['tape'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: W } };
    },
  };
}

/** Suomenkielinen kasvatuslaatikko (testit). */
export const planterModel = createPlanterModel('fi');
