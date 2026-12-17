import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { TRELLIS_TEXTS, type TrellisTextCtx } from './trellis.texts';

// Köynnöstuki: kaksi pystyä maahan ja niiden etupinnalle ruudukko 22×45-listoista.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä; etupuoli on +Z):
// - 2 pystyä 48×48 leveyden ulkoreunoilla. Alimmat GROUND mm menevät maahan.
// - Vaakalistat 22×45 pystyjen etupinnalla koko leveydeltä, ensimmäinen maanpinnan tasolla ja ylin pystyjen
//   yläpään tasalla, tasavälein (enintään MAX_PITCH mm).
// - Pystylistat 22×45 vaakalistojen edessä, uloimmat pystyjen ulkoreunojen tasalla.
// Ruuvit: 4,5×50 vaakalistan (22) läpi pystyyn → 28 mm (pysty 48 mm); 4×40 pystylistan (22) läpi vaakalistaan
// → 18 mm (lista 22 mm).

const T = 22;
const SLAT_W = 45;
const POST = 48;
const GROUND = 400; // maahan menevä osa pystyistä
const MAX_PITCH = 250; // vaakalistojen enimmäisväli
const MAX_V_PITCH = 200; // pystylistojen enimmäisväli

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Vaakalistojen määrä korkeudella `height` (ensimmäinen maanpinnalla, viimeinen pystyjen yläpäässä). */
export const horizontalCount = (height: number): number => Math.ceil((height - GROUND - SLAT_W) / MAX_PITCH) + 1;
/** Pystylistojen määrä leveydellä `width` (uloimmat pystyjen ulkoreunoilla). */
export const verticalCount = (width: number): number => Math.max(3, Math.ceil((width - SLAT_W) / MAX_V_PITCH) + 1);

/**
 * Köynnöstuki valitulla kielellä. Kieli vaikuttaa vain teksteihin (trellis.texts.ts): osat, mitat ja
 * määrät ovat samat kaikilla kielillä.
 */
export function createTrellisModel(lang: Lang = 'fi'): ProjectModel {
  const tx = TRELLIS_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'trellis',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'garden',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 600, max: 1500, step: 100, default: 900 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 1400, max: 2400, step: 100, default: 1800, help: tx.params.heightHelp },
    ],
    build(v) {
      const W = v.width;
      const H = v.height;
      const nh = horizontalCount(H);
      const nv = verticalCount(W);
      const lattice = H - GROUND; // ruudukon korkeus maanpinnasta
      const hPitch = (lattice - SLAT_W) / (nh - 1);
      const vPitch = (W - SLAT_W) / (nv - 1);
      const zPost = -T; // pystyjen keskipiste: syvyys 2 × 22 + 48 = 92 mm keskitetään
      const zHoriz = zPost + POST / 2 + T / 2; // vaakalistat pystyjen etupinnalla
      const zVert = zHoriz + T; // pystylistat vaakalistojen edessä
      const depth = POST + 2 * T;

      const parts: Part[] = [
        {
          id: 'post',
          name: tx.parts.post,
          profileId: '48x48',
          length: H,
          quantity: 2,
          placements: [-1, 1].map((sx) => box(sx * (W / 2 - POST / 2), H / 2, zPost, POST, H, POST)),
        },
        {
          id: 'rail',
          name: tx.parts.rail,
          profileId: '22x45',
          length: W,
          quantity: nh,
          placements: Array.from({ length: nh }, (_, i) => box(0, GROUND + SLAT_W / 2 + i * hPitch, zHoriz, W, SLAT_W, T)),
        },
        {
          id: 'slat',
          name: tx.parts.slat,
          profileId: '22x45',
          length: lattice,
          quantity: nv,
          placements: Array.from({ length: nv }, (_, j) =>
            box(-W / 2 + SLAT_W / 2 + j * vPitch, GROUND + lattice / 2, zVert, SLAT_W, lattice, T),
          ),
        },
      ];

      const railScrews = nh * 2 * 2; // vaakalista × 2 pystyä × 2 ruuvia
      const slatScrews = nv * nh; // yksi ruuvi jokaiseen risteykseen

      const ctx: TrellisTextCtx = {
        mm: nf,
        W,
        H,
        ground: GROUND,
        above: lattice,
        horizontal: nh,
        vertical: nv,
        hPitch: Math.round(hPitch),
        vPitch: Math.round(vPitch),
        railScrews,
        slatScrews,
        depth,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: railScrews, note: tx.notes.screw50(ctx) },
        { fastenerId: 'screw-4x40', quantity: slatScrews, note: tx.notes.screw40(ctx) },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'level', 'sander'];

      const S = tx.steps;
      const step = (id: keyof typeof S, highlightPartIds: string[], stepToolIds: string[], assemblesPartIds?: string[]): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        ...(assemblesPartIds ? { assemblesPartIds } : {}),
        toolIds: stepToolIds,
      });
      const all = ['post', 'rail', 'slat'];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('rails', ['post', 'rail'], ['drill', 'bits', 'square', 'tape']),
        step('slats', ['slat'], ['drill', 'bits', 'square', 'tape']),
        step('finish', all, ['sander'], []),
        step('place', ['post'], ['level', 'tape'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: W, height: H, depth } };
    },
  };
}

/** Suomenkielinen köynnöstuki (testit). */
export const trellisModel = createTrellisModel('fi');
