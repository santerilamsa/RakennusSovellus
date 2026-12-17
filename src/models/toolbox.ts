import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { TOOLBOX_TEXTS, type ToolboxTextCtx } from './toolbox.texts';

// Työkalulaatikko: kaksi korkeaa päätylautaa, pohja ja sivulaudat niiden välissä sekä kantopuu päätyjen yläpäässä.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 2 päätylautaa 22×195 koko korkeudelle (syvyys 195 mm).
// - Pohja 22×195 päätylautojen välissä lattiatasossa.
// - Sivulaudat 22×95 pinottuna pohjan päälle etu- ja takareunaan päätylautojen välissä. Lautoja pinotaan niin
//   monta kuin kantopuun alle mahtuu, kun käsille jää vähintään HANDLE_OPENING mm tilaa.
// - Kantopuu 48×48 päätylautojen välissä yläpäässä.
// Ruuvit: 4,5×50 päätylaudan (22) läpi sivu- ja pohjalaudan päähän → 28 mm; 5×80 päätylaudan läpi kantopuun
// päähän → 58 mm; 4×40 pohjan (22) läpi sivulaudan alareunaan → 18 mm.

const T = 22; // lautojen paksuus
const D = 195; // syvyys = päätylaudan leveys
const SIDE_W = 95; // sivulaudan leveys
const HANDLE = 48; // kantopuun koko (48×48)
const HANDLE_OPENING = 100; // vähintään tämän verran tilaa käsille sivulautojen ja kantopuun välissä

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Pinottavien sivulautojen määrä korkeudella `height`: käsille jää vähintään HANDLE_OPENING mm. */
export function sideBoardLevels(height: number): number {
  return Math.floor((height - HANDLE - HANDLE_OPENING - T) / SIDE_W);
}

/**
 * Työkalulaatikko valitulla kielellä. Kieli vaikuttaa vain teksteihin (toolbox.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createToolboxModel(lang: Lang = 'fi'): ProjectModel {
  const tx = TOOLBOX_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'toolbox',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'workshop',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 400, max: 800, step: 10, default: 550 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 360, max: 560, step: 10, default: 400, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const H = v.height;
      const inner = L - 2 * T; // päätylautojen väli
      const levels = sideBoardLevels(H);
      const sideTop = T + levels * SIDE_W;
      const opening = H - HANDLE - sideTop;

      const parts: Part[] = [
        {
          id: 'end',
          name: tx.parts.end,
          profileId: '22x195',
          length: H,
          quantity: 2,
          placements: [-1, 1].map((sx) => box(sx * (L / 2 - T / 2), H / 2, 0, T, H, D)),
        },
        {
          id: 'bottom',
          name: tx.parts.bottom,
          profileId: '22x195',
          length: inner,
          quantity: 1,
          placements: [box(0, T / 2, 0, inner, T, D)],
        },
        {
          id: 'side',
          name: tx.parts.side,
          profileId: '22x95',
          length: inner,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) =>
            [-1, 1].map((sz) => box(0, T + SIDE_W / 2 + j * SIDE_W, sz * (D / 2 - T / 2), inner, SIDE_W, T)),
          ).flat(),
        },
        {
          id: 'handle',
          name: tx.parts.handle,
          profileId: '48x48',
          length: inner,
          quantity: 1,
          placements: [box(0, H - HANDLE / 2, 0, inner, HANDLE, HANDLE)],
        },
      ];

      const endScrews = 2 * levels * 2 * 2 + 2 * 2; // sivulaudat (2 päätä × 2 ruuvia) + pohja (2 päätä × 2 ruuvia)
      const handleScrews = 2 * 2;
      const bottomScrews = 2 * (Math.ceil(inner / 150) + 1); // pohjasta sivulautojen alareunaan, 2 sivua

      const ctx: ToolboxTextCtx = {
        mm: nf,
        L,
        H,
        D,
        inner,
        levels,
        sideTop,
        opening,
        handleBottom: H - HANDLE,
        endScrews,
        handleScrews,
        bottomScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: endScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-5x80', quantity: handleScrews, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4x40', quantity: bottomScrews, note: tx.notes.screw40(ctx) },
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
      const all = ['end', 'bottom', 'side', 'handle'];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['end'], ['tape', 'square', 'pencil'], []),
        step('base', ['end', 'bottom'], ['drill', 'bits', 'clamps', 'square']),
        step('sides', ['side'], ['drill', 'bits', 'clamps', 'square']),
        step('handle', ['handle'], ['drill', 'bits', 'clamps', 'tape']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen työkalulaatikko (testit). */
export const toolboxModel = createToolboxModel('fi');
