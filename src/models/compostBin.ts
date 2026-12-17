import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { boardCenters, boardLayout } from './boardLayout';
import { COMPOST_BIN_TEXTS, type CompostBinTextCtx } from './compostBin.texts';

// Kompostilaatikko: rimaseinäinen avopohjainen laatikko, nosteltavat etulaudat ja irrotettava kansi.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä; takaseinä on −Z):
// - 4 kulmapystyä 48×48 sivuseinien sisäpuolella.
// - Sivulaudat 22×95 koko syvyydeltä pystyjen ulkopuolella, rakoa laudoille GAP mm ilmankiertoa varten.
// - Takalaudat 22×95 sivulautojen välissä pystyjen ulkopuolella.
// - Etulaudat 22×95 irrallaan etupystyjen välissä; niitä pitävät paikallaan etupystyjen etupintaan ruuvatut
//   ohjainlistat 22×45, jotka peittävät etulautojen päät. Laudat nostetaan pois yksitellen kompostia otettaessa.
// - Kansi: 22×… laudat poikittain sivuseinien päällä ja kaksi 22×45-tukilistaa laudoilla.
// Ruuvit: 4,5×50 laudan (22) läpi pystyyn → 28 mm; 4×40 tukilistan (22) läpi kannen lautaan → 18 mm.

const T = 22;
const SLAT = 95; // rimalaudan leveys
const GAP = 15; // rako lautojen välissä (ilmankierto)
const PITCH = SLAT + GAP;
const POST = 48;
const GUIDE_W = 45;
const GUIDE_OVER = 17; // kuinka paljon ohjainlista peittää etulaudan päätä
const CLEARANCE = 4; // etulaudan ja pystyjen välinen yhteisrako (2 + 2)

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Rimalautojen määrä seinällä korkeudella `height` (korkeus = n × 110 − 15). */
export const slatLevels = (height: number): number => Math.round((height + GAP) / PITCH);
/** Seinien todellinen korkeus rimalautojen mukaan. */
export const wallHeight = (levels: number): number => levels * PITCH - GAP;

/**
 * Kompostilaatikko valitulla kielellä. Kieli vaikuttaa vain teksteihin (compostBin.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createCompostBinModel(lang: Lang = 'fi'): ProjectModel {
  const tx = COMPOST_BIN_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'compost-bin',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'garden',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 800, max: 1400, step: 100, default: 1000 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 800, max: 1200, step: 100, default: 1000 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 645, max: 1085, step: 110, default: 865, help: tx.params.heightHelp },
    ],
    build(v) {
      const W = v.width;
      const D = v.depth;
      const n = slatLevels(v.height);
      const H = wallHeight(n);
      const backLen = W - 2 * T;
      const postGapX = W - 2 * T - 2 * POST; // etupystyjen sisäreunojen väli
      const frontLen = postGapX - CLEARANCE;
      const lid = boardLayout(D);
      const lidCenters = boardCenters(lid);
      const total = H + 2 * T;

      const px = W / 2 - T - POST / 2;
      const zBack = -D / 2 + T + POST / 2;
      const zFront = D / 2 - T - POST / 2;
      const slatY = (j: number) => SLAT / 2 + j * PITCH;
      const slatsAt = (make: (y: number) => Box[]) => Array.from({ length: n }, (_, j) => make(slatY(j))).flat();
      const guideX = W / 2 - T - POST - GUIDE_OVER + GUIDE_W / 2;

      const parts: Part[] = [
        {
          id: 'post',
          name: tx.parts.post,
          profileId: '48x48',
          length: H,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [zBack, zFront].map((z) => box(sx * px, H / 2, z, POST, H, POST))),
        },
        {
          id: 'side-slat',
          name: tx.parts.side,
          profileId: '22x95',
          length: D,
          quantity: 2 * n,
          placements: slatsAt((y) => [-1, 1].map((sx) => box(sx * (W / 2 - T / 2), y, 0, T, SLAT, D))),
        },
        {
          id: 'back-slat',
          name: tx.parts.back,
          profileId: '22x95',
          length: backLen,
          quantity: n,
          placements: slatsAt((y) => [box(0, y, -D / 2 + T / 2, backLen, SLAT, T)]),
        },
        {
          id: 'guide',
          name: tx.parts.guide,
          profileId: '22x45',
          length: H,
          quantity: 2,
          placements: [-1, 1].map((sx) => box(sx * guideX, H / 2, D / 2 - T / 2, GUIDE_W, H, T)),
        },
        {
          id: 'front-slat',
          name: tx.parts.front,
          profileId: '22x95',
          length: frontLen,
          quantity: n,
          placements: slatsAt((y) => [box(0, y, D / 2 - T - T / 2, frontLen, SLAT, T)]),
        },
        {
          id: 'lid-board',
          name: tx.parts.lidBoard,
          profileId: `22x${lid.width}`,
          length: W,
          quantity: lid.count,
          placements: lidCenters.map((c) => box(0, H + T / 2, -D / 2 + c, W, T, lid.width)),
        },
        {
          id: 'lid-cleat',
          name: tx.parts.lidCleat,
          profileId: '22x45',
          length: D,
          quantity: 2,
          placements: [-1, 1].map((sx) => box(sx * (W / 2 - 150), H + T + T / 2, 0, GUIDE_W, T, D)),
        },
      ];

      const slatScrews = n * (2 * 2 * 2 + 2 * 2); // sivulaudat (2 laudaa × 2 pystyä × 2) + takalaudat (2 pystyä × 2)
      const guideScrews = 2 * Math.max(3, Math.ceil(H / 250));
      const screws50 = slatScrews + guideScrews;
      const lidScrews = 2 * lid.count * 2; // 2 tukilistaa × laudat × 2 ruuvia

      const ctx: CompostBinTextCtx = {
        mm: nf,
        W,
        D,
        H,
        total,
        levels: n,
        gap: GAP,
        backLen,
        frontLen,
        lidCount: lid.count,
        lidWidth: lid.width,
        lidGap: lid.gap,
        slatScrews,
        guideScrews,
        lidScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-4x40', quantity: lidScrews, note: tx.notes.screw40(ctx) },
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
      const all = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('sides', ['post', 'side-slat'], ['drill', 'bits', 'square', 'tape']),
        step('back', ['back-slat'], ['drill', 'bits', 'square', 'level']),
        step('guides', ['guide'], ['drill', 'bits', 'square', 'tape']),
        step('front', ['front-slat'], ['tape']),
        step('lid', ['lid-board', 'lid-cleat'], ['drill', 'bits', 'square', 'tape']),
        step('place', ['post'], ['level', 'tape'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: total, depth: D } };
    },
  };
}

/** Suomenkielinen kompostilaatikko (testit). */
export const compostBinModel = createCompostBinModel('fi');
