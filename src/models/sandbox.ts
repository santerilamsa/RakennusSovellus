import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { SANDBOX_TEXTS, type SandboxTextCtx } from './sandbox.texts';

// Hiekkalaatikko: avopohjainen kehys, jonka päällä kiertää istuinlauta joka sivulla.
//
// Rakenne (X = pituus, Y = ylös, Z = leveys, origo lattiatasossa keskellä):
// - Seinälaudat 22×145 pinottuina vaakaan, kerroksia WALL_H / 145. Pitkien sivujen laudat koko pituudelta,
//   päätyjen laudat niiden välissä.
// - Pystyt 48×48 seinälautojen sisäpuolella: kulmissa ja pitkillä sivuilla enintään POST_SPACING välein.
//   Pystyn yläpää on seinän yläreunan tasalla (korkeus = seinän korkeus).
// - Istuinlaudat 22×145 lappeellaan seinän päällä, ulkoreuna seinän ulkopinnan tasalla. Pitkät lankut
//   koko pituudelta, päätylaudat niiden välissä. Lauta ulottuu 145 mm sisäänpäin ja nojaa seinään ja pystyihin.
// Ruuvit: 4,5×50 seinälaudan (22) läpi pystyyn → 28 mm < 48; istuinlauta (22) → 28 mm pystyyn.

const T = 22; // lautojen paksuus
const BOARD = 145; // laudan leveys
const POST = 48; // pystyt 48×48
const POST_SPACING = 700; // pystyjen väli enintään (keskeltä keskelle)

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Välipystyjen määrä kulmapystyjen välillä, kun pystyjen keskipisteiden väli on `span`. */
export const midPostCount = (span: number): number => Math.max(0, Math.ceil(span / POST_SPACING - 1e-9) - 1);

/** Pystyjen keskipisteet välillä −span/2 … span/2 (kulmat mukaan lukien). */
const postLine = (span: number): number[] => {
  const n = midPostCount(span) + 1;
  return Array.from({ length: n + 1 }, (_, i) => -span / 2 + (i * span) / n);
};

/**
 * Hiekkalaatikko valitulla kielellä. Kieli vaikuttaa vain teksteihin (sandbox.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createSandboxModel(lang: Lang = 'fi'): ProjectModel {
  const tx = SANDBOX_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'sandbox',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'kids',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 1200, max: 2400, step: 100, default: 1500 },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 1000, max: 2000, step: 100, default: 1500 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 290, max: 435, step: 145, default: 290, help: tx.params.heightHelp },
    ],
    build(v) {
      const L = v.length;
      const W = v.width;
      const levels = Math.round(v.height / BOARD);
      const Hw = levels * BOARD; // seinän korkeus
      const total = Hw + T; // istuinlaudan yläpinta
      const endLen = W - 2 * T; // päätyseinälauta
      const seatEndLen = W - 2 * BOARD; // päätyistuinlauta

      const px = L / 2 - T - POST / 2; // pystyjen keskilinjat
      const pz = W / 2 - T - POST / 2;
      const xs = postLine(2 * px);
      const zs = postLine(2 * pz);
      const postPlacements: Box[] = [
        ...xs.flatMap((x) => [-1, 1].map((s) => box(x, Hw / 2, s * pz, POST, Hw, POST))),
        ...zs.slice(1, -1).flatMap((z) => [-1, 1].map((s) => box(s * px, Hw / 2, z, POST, Hw, POST))),
      ];
      const midLong = xs.length - 2;
      const midEnd = zs.length - 2;

      const levelY = (j: number) => BOARD / 2 + j * BOARD;
      const parts: Part[] = [
        { id: 'post', name: tx.parts.post, profileId: '48x48', length: Hw, quantity: postPlacements.length, placements: postPlacements },
        {
          id: 'wall-long',
          name: tx.parts.wallLong,
          profileId: '22x145',
          length: L,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) => [-1, 1].map((s) => box(0, levelY(j), s * (W / 2 - T / 2), L, BOARD, T))).flat(),
        },
        {
          id: 'wall-end',
          name: tx.parts.wallEnd,
          profileId: '22x145',
          length: endLen,
          quantity: 2 * levels,
          placements: Array.from({ length: levels }, (_, j) => [-1, 1].map((s) => box(s * (L / 2 - T / 2), levelY(j), 0, T, BOARD, endLen))).flat(),
        },
        {
          id: 'seat-long',
          name: tx.parts.seatLong,
          profileId: '22x145',
          length: L,
          quantity: 2,
          placements: [-1, 1].map((s) => box(0, Hw + T / 2, s * (W / 2 - BOARD / 2), L, T, BOARD)),
        },
        {
          id: 'seat-end',
          name: tx.parts.seatEnd,
          profileId: '22x145',
          length: seatEndLen,
          quantity: 2,
          placements: [-1, 1].map((s) => box(s * (L / 2 - BOARD / 2), Hw + T / 2, 0, BOARD, T, seatEndLen)),
        },
      ];

      const posts = postPlacements.length;
      const wallScrews = levels * 2 * (2 + midLong) * 2 + levels * 2 * (2 + midEnd) * 2;
      const seatScrews = posts * 2;

      const ctx: SandboxTextCtx = { mm: nf, L, W, Hw, total, levels, endLen, seatEndLen, posts, midLong, midEnd, wallScrews, seatScrews, boards: 4 * levels };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: wallScrews + seatScrews, note: tx.notes.screw(ctx) },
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
      const all = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('walls', ['post', 'wall-long', 'wall-end'], ['drill', 'bits', 'square', 'tape']),
        step('seat', ['seat-long', 'seat-end'], ['drill', 'bits', 'tape']),
        step('place', all, ['level', 'tape'], []),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: total, depth: W } };
    },
  };
}

/** Suomenkielinen hiekkalaatikko (testit). */
export const sandboxModel = createSandboxModel('fi');
