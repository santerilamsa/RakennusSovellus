import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { PLANT_STAND_TEXTS, type PlantStandTextCtx } from './plantStand.texts';

// Porrasmainen kukkateline: porrastettu teline, jossa jokainen taso on edellistä korkeammalla.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä; alin taso on edessä, +Z):
// - Jokaisella tasolla 2 pystyä 48×48, joiden korkeus on tason yläpinta miinus laudan paksuus.
//   Pystyt ovat sivujen ulkoreunasta T mm sisällä, jotta sivukisko mahtuu niiden ulkopuolelle.
// - Hyllylaudat 22×145 pystyjen päällä koko leveydeltä, tasojen väliin jää 5 mm:n rako.
// - 2 sivukiskoa 22×70 pystyjen ulkopuolella alhaalla sitovat kaikki tasot yhteen.
// Ruuvit: 4,5×50 hyllylaudan (22) läpi pystyn päähän → 28 mm (pysty 48 mm); 4,5×50 sivukiskon (22) läpi pystyyn → 28 mm.

const T = 22;
const POST = 48;
const BOARD = 145; // hyllylaudan leveys
const PITCH = 150; // tasojen syvyysväli (lauta + 5 mm rako)
const RAIL_W = 70;
const RAIL_Y = 80; // sivukiskon alareuna lattiasta

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Telineen syvyys tasojen määrällä `tiers`. */
export const standDepth = (tiers: number): number => (tiers - 1) * PITCH + BOARD;

/**
 * Porrasmainen kukkateline valitulla kielellä. Kieli vaikuttaa vain teksteihin (plantStand.texts.ts): osat,
 * mitat ja määrät ovat samat kaikilla kielillä.
 */
export function createPlantStandModel(lang: Lang = 'fi'): ProjectModel {
  const tx = PLANT_STAND_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'plant-stand',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'garden',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 400, max: 1000, step: 100, default: 600 },
      { id: 'tiers', label: tx.params.tiers, unit: 'kpl', min: 3, max: 5, step: 1, default: 4 },
      { id: 'rise', label: tx.params.rise, unit: 'mm', min: 200, max: 300, step: 25, default: 250, help: tx.params.riseHelp },
    ],
    build(v) {
      const W = v.width;
      const n = v.tiers;
      const rise = v.rise;
      const D = standDepth(n);
      const H = n * rise;
      const tierZ = (i: number) => D / 2 - BOARD / 2 - i * PITCH; // alin taso edessä
      const tops = Array.from({ length: n }, (_, i) => (i + 1) * rise);
      const px = W / 2 - T - POST / 2;
      const railLen = (n - 1) * PITCH + POST;
      const railZ = (tierZ(0) + tierZ(n - 1)) / 2;

      const parts: Part[] = [
        ...tops.map(
          (top, i): Part => ({
            id: `post-${i + 1}`,
            name: `${tx.parts.post} ${i + 1}`,
            profileId: '48x48',
            length: top - T,
            quantity: 2,
            placements: [-1, 1].map((sx) => box(sx * px, (top - T) / 2, tierZ(i), POST, top - T, POST)),
          }),
        ),
        {
          id: 'shelf',
          name: tx.parts.shelf,
          profileId: '22x145',
          length: W,
          quantity: n,
          placements: tops.map((top, i) => box(0, top - T / 2, tierZ(i), W, T, BOARD)),
        },
        {
          id: 'rail',
          name: tx.parts.rail,
          profileId: '22x70',
          length: railLen,
          quantity: 2,
          placements: [-1, 1].map((sx) => box(sx * (W / 2 - T / 2), RAIL_Y + RAIL_W / 2, railZ, T, RAIL_W, railLen)),
        },
      ];

      const shelfScrews = n * 2 * 2; // taso × 2 pystyä × 2 ruuvia
      const railScrews = 2 * n * 2; // 2 kiskoa × n pystyä × 2 ruuvia
      const screws = shelfScrews + railScrews;

      const postIds = tops.map((_, i) => `post-${i + 1}`);
      const ctx: PlantStandTextCtx = {
        mm: nf,
        W,
        D,
        H,
        tiers: n,
        rise,
        pitch: PITCH,
        topHeights: tops,
        postLengths: tops.map((t) => t - T),
        railLen,
        screws,
        shelfScrews,
        railScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws, note: tx.notes.screw(ctx) },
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
      const all = [...postIds, 'shelf', 'rail'];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', postIds, ['tape', 'square', 'pencil'], []),
        step('sides', [...postIds, 'rail'], ['drill', 'bits', 'clamps', 'square']),
        step('shelves', ['shelf'], ['drill', 'bits', 'clamps', 'square']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen porrasmainen kukkateline (testit). */
export const plantStandModel = createPlantStandModel('fi');
