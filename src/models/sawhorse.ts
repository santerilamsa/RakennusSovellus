import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { SAWHORSE_TEXTS, type SawhorseTextCtx } from './sawhorse.texts';

// Sahapukki (yksi tai pari): 48×98-ylärimpi, jalat rimpien kyljissä ja leveät jalkapalkit lattialla.
//
// Rakenne (X = leveys eli rimpi, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - Rimpi 48×98 syrjällään koko leveydelle, yläpinta pukin korkeudella.
// - Neljä jalkaa 48×98 (leveä puoli X-suuntaan) rimmen etu- ja takakyljissä, rimmen päiden kohdalla,
//   lattiasta rimmen yläpintaan.
// - Kaksi jalkapalkkia 48×98 syrjällään syvyyssuunnassa jalkojen sisäkyljissä lattialla: ne levittävät
//   pukin kannan koko F:ään, joka on n. 0,8 × korkeus, ja estävät kaatumisen poikittain.
// - Kaksi tukilautaa 22×95 jalkojen ulkokyljissä rimmen suuntaisesti: ne estävät pukin vinoutumisen.
// Ruuvit: 5×80 jalka (48) läpi rimpeen (48) → 32 mm < 48; 5×80 jalkapalkki (48) läpi jalkaan (98) → 32 mm;
// 4,5×50 tukilauta (22) läpi jalkaan (48) → 28 mm < 48.

const BEAM_T = 48; // rimmen paksuus (Z)
const BEAM_H = 98; // rimmen korkeus (Y)
const LEG_X = 98; // jalan leveys X-suunnassa
const LEG_T = 48; // jalan paksuus Z-suunnassa
const FOOT_T = 48; // jalkapalkin paksuus (X)
const FOOT_H = 98; // jalkapalkin korkeus (Y)
const BRACE_T = 22; // tukilaudan paksuus (Z)
const BRACE_W = 95; // tukilaudan leveys (Y)
const BRACE_BOTTOM = 200; // tukilaudan alareuna lattiasta
const FOOT_MIN = 400;
const FOOT_MAX = 640;
const PAIR_GAP = 200; // parin pukkien väli (jalkapalkkien päiden välissä)

/** Jalkapalkin pituus eli pukin kannan syvyys: n. 0,8 × korkeus, 10 mm:n tarkkuudella. */
export function footLength(height: number): number {
  return Math.min(FOOT_MAX, Math.max(FOOT_MIN, Math.round((0.8 * height) / 10) * 10));
}

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Sahapukki valitulla kielellä. Kieli vaikuttaa vain teksteihin (sawhorse.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createSawhorseModel(lang: Lang = 'fi'): ProjectModel {
  const tx = SAWHORSE_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'sawhorse',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'workshop',
    params: [
      { id: 'height', label: tx.params.height, unit: 'mm', min: 500, max: 800, step: 10, default: 650 },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 600, max: 1200, step: 10, default: 800 },
      { id: 'count', label: tx.params.count, unit: 'kpl', min: 1, max: 2, step: 1, default: 2, help: tx.params.countHelp },
    ],
    build(v) {
      const H = v.height;
      const W = v.width;
      const count = Math.max(1, Math.min(2, Math.round(v.count ?? 2)));
      const F = footLength(H);

      const legX = W / 2 - LEG_X / 2;
      const legZ = BEAM_T / 2 + LEG_T / 2;
      const footX = W / 2 - LEG_X - FOOT_T / 2;
      const braceZ = legZ + LEG_T / 2 + BRACE_T / 2;
      const offsets = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * (F + PAIR_GAP));
      const each = <T,>(make: (zo: number) => T[]): T[] => offsets.flatMap(make);

      const parts: Part[] = [
        {
          id: 'beam',
          name: tx.parts.beam,
          profileId: '48x98',
          length: W,
          quantity: count,
          placements: each((zo) => [box(0, H - BEAM_H / 2, zo, W, BEAM_H, BEAM_T)]),
        },
        {
          id: 'leg',
          name: tx.parts.leg,
          profileId: '48x98',
          length: H,
          quantity: 4 * count,
          placements: each((zo) =>
            [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * legX, H / 2, zo + sz * legZ, LEG_X, H, LEG_T))),
          ),
        },
        {
          id: 'foot',
          name: tx.parts.foot,
          profileId: '48x98',
          length: F,
          quantity: 2 * count,
          placements: each((zo) => [-1, 1].map((sx) => box(sx * footX, FOOT_H / 2, zo, FOOT_T, FOOT_H, F))),
        },
        {
          id: 'brace',
          name: tx.parts.brace,
          profileId: '22x95',
          length: W,
          quantity: 2 * count,
          placements: each((zo) => [-1, 1].map((sz) => box(0, BRACE_BOTTOM + BRACE_W / 2, zo + sz * braceZ, W, BRACE_W, BRACE_T))),
        },
      ];

      const legScrews = 4 * 2; // 4 jalkaa × 2 ruuvia rimpeen
      const footScrews = 2 * 2 * 2; // 2 jalkapalkkia × 2 jalkaa × 2 ruuvia
      const braceScrews = 2 * 2 * 2; // 2 tukilautaa × 2 jalkaa × 2 ruuvia

      const ctx: SawhorseTextCtx = {
        mm: nf,
        W,
        H,
        F,
        count,
        legInset: LEG_X,
        braceBottom: BRACE_BOTTOM,
        beamTop: H,
        footScrews: (legScrews + footScrews) * count,
        braceScrews: braceScrews * count,
        diagonal: Math.round(Math.hypot(W, H)),
        pairGap: PAIR_GAP,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: (legScrews + footScrews) * count, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: braceScrews * count, note: tx.notes.screw50(ctx) },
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
      const steps: BuildStep[] = [
        step('cut', ['beam', 'leg', 'foot', 'brace'], ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['beam'], ['tape', 'square', 'pencil'], []),
        step('legs', ['beam', 'leg'], ['drill', 'bits', 'clamps', 'square']),
        step('feet', ['foot', 'leg'], ['drill', 'bits', 'clamps', 'square'], ['foot']),
        step('braces', ['brace', 'leg'], ['drill', 'bits', 'tape', 'square'], ['brace']),
        step('finish', ['beam', 'leg', 'foot', 'brace'], ['sander', 'level'], []),
      ];

      const overallDepth = count * F + (count - 1) * PAIR_GAP;
      return { parts, fasteners, toolIds, steps, overall: { width: W, height: H, depth: overallDepth } };
    },
  };
}

/** Suomenkielinen sahapukki (testit). */
export const sawhorseModel = createSawhorseModel('fi');
