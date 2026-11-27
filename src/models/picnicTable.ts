import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { PICNIC_TABLE_TEXTS, type PicnicTableTextCtx } from './picnicTable.texts';

// Piknikpöytä: pöytä ja kaksi penkkiä samassa rungossa, suorat jalat (Box-malli ei tue vinoja osia).
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä; penkit z < 0 ja z > 0):
// - Runko koostuu 2–3 poikittaisesta kehikosta. Kehikossa on kaksi tasoa X-suunnassa:
//   ulkotasossa pystyosat (pöydän jalat ja penkin jalat, 48×98, 48 mm X-suunnassa) ja sisätasossa
//   vaakaosat (kannen poikkipuu ja penkkipuu, 48×98 syrjällään). Osat ovat kyljet vastakkain ja
//   ne ruuvataan 4 × 5×80 jokaisesta risteyksestä (48 mm läpi → 32 mm toiseen 48 mm osaan, ei läpi).
// - Pöydän jalat ulottuvat lattiasta kansilautojen alapintaan; kannen poikkipuun yläpinta on jalkojen
//   yläpään tasalla, päät 20 mm kannen reunasta sisällä ja jalkojen ulkopinnat poikkipuun päiden tasalla.
// - Penkkipuu kulkee pöydän jalkojen kylkeä pitkin molempien penkkien alle; sen päissä penkin jalat
//   (ulkopinta penkkipuun pään tasalla), joten penkkipuu on tuettu neljästä kohdasta eikä jää ulokkeeksi.
// - Vinotuen korvaa keskijuoksu (48×98 lappeellaan) penkkipuiden päällä keskellä koko kehikkovälin
//   mitalta: se sitoo kehikot toisiinsa ja pitää ne pystyssä ja oikealla etäisyydellä.
// - Kansi 28×95-laudoista pöydän pituussuunnassa 5–10 mm välein; jos lautoja ei saa jaettua tasan,
//   reunimmaiset halkaistaan. Penkeissä 3 × 28×95 kummallakin puolella 6 mm välein.
// - Kehikot ovat OVERHANG mm kannen päistä sisällä; pitkissä pöydissä lisätään keskikehikko, jotta
//   kansi- ja istuinlautojen vapaa jänneväli on enintään MAX_SPAN.
// Ruuvit: 4,5×50 kansi- ja istuinlautojen (28) läpi → 22 mm poikkipuuhun, 2 / lauta / kehikko.

const BOARD_T = 28; // kansi- ja istuinlaudat 28×95
const BOARD_W = 95;
const FRAME_T = 48; // runko 48×98
const FRAME_H = 98;
const TOP_GAP = 5; // kansilautojen väli vähintään
const MAX_TOP_GAP = 10; // kansilautojen väli enintään
const SEAT_BOARDS = 3; // istuinlautoja / penkki
const SEAT_GAP = 6;
const SEAT_W = SEAT_BOARDS * BOARD_W + (SEAT_BOARDS - 1) * SEAT_GAP; // 297
const SEAT_OFFSET = 120; // istuimen etureuna pöydän reunasta ulospäin
const CLEAT_INSET = 20; // kannen poikkipuun pää kannen reunasta sisällä
const BEAM_INSET = 20; // penkkipuun pää istuimen takareunasta sisällä
const OVERHANG = 250; // kannen pää kehikon ulkopinnasta
const MAX_SPAN = 1300; // kansi- ja istuinlautojen vapaa jänneväli kehikoiden välissä enintään
const FRAME_SCREWS_PER_JOINT = 4;

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Kansilautojen jako leveydelle `width`: kokonaiset 95 mm laudat 5–10 mm välein. Jos välistä tulisi
 * yli 10 mm, lisätään lauta ja halkaistaan kaksi reunimmaista (`edgeWidth` < 95).
 */
export function topBoardLayout(width: number) {
  const n = Math.max(2, Math.floor((width + TOP_GAP) / (BOARD_W + TOP_GAP)));
  const gap = (width - n * BOARD_W) / (n - 1);
  if (gap <= MAX_TOP_GAP + 1e-9) return { count: n, edgeWidth: BOARD_W, gap, ripped: false };
  const count = n + 1;
  const edgeWidth = Math.floor((width - (count - 2) * BOARD_W - (count - 1) * TOP_GAP) / 2);
  return { count, edgeWidth, gap: (width - 2 * edgeWidth - (count - 2) * BOARD_W) / (count - 1), ripped: true };
}

/** Kehikoiden määrä: vähintään 2, ja lisää kunnes lautojen vapaa jänneväli ≤ MAX_SPAN. */
export function frameCount(length: number): number {
  const span = (n: number) => (length - 2 * OVERHANG - n * 2 * FRAME_T) / (n - 1);
  let n = 2;
  while (span(n) > MAX_SPAN) n++;
  return n;
}

/**
 * Piknikpöytä valitulla kielellä. Kieli vaikuttaa vain teksteihin (picnicTable.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createPicnicTableModel(lang: Lang = 'fi'): ProjectModel {
  const tx = PICNIC_TABLE_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'picnic-table',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'outdoor',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 1200, max: 2400, step: 50, default: 1800 },
      {
        id: 'tableWidth',
        label: tx.params.tableWidth,
        unit: 'mm',
        min: 600,
        max: 900,
        step: 10,
        default: 700,
        help: tx.params.tableWidthHelp,
      },
      { id: 'tableHeight', label: tx.params.tableHeight, unit: 'mm', min: 700, max: 780, step: 10, default: 740 },
      {
        id: 'benchHeight',
        label: tx.params.benchHeight,
        unit: 'mm',
        min: 400,
        max: 460,
        step: 10,
        default: 440,
        help: tx.params.benchHeightHelp,
      },
    ],
    build(v) {
      const L = v.length;
      const W = v.tableWidth;
      const H = v.tableHeight;
      const Hb = v.benchHeight;

      const layout = topBoardLayout(W);
      const nFrames = frameCount(L);

      // --- Z-suunnan mitat ---
      const seatInner = W / 2 + SEAT_OFFSET; // istuimen etureuna
      const seatOuter = seatInner + SEAT_W; // istuimen takareuna
      const cleatLen = W - 2 * CLEAT_INSET;
      const beamLen = 2 * (seatOuter - BEAM_INSET);
      const tableLegZ = cleatLen / 2 - FRAME_H / 2;
      const benchLegZ = beamLen / 2 - FRAME_H / 2;
      const depth = 2 * seatOuter;

      // --- Y-suunnan mitat ---
      const tableLegLen = H - BOARD_T;
      const benchLegLen = Hb - BOARD_T;
      const cleatY = tableLegLen - FRAME_H / 2;
      const beamY = benchLegLen - FRAME_H / 2;

      // --- Kehikot X-suunnassa: liitostaso xj, pystyosat ulkopuolella (s = −1 vasemmalle) ---
      const outerJ = L / 2 - OVERHANG - FRAME_T; // uloimman kehikon liitostaso
      const frames = Array.from({ length: nFrames }, (_, i) => {
        const xj = -outerJ + (i * 2 * outerJ) / (nFrames - 1);
        const s = xj > 0 ? 1 : -1;
        return { post: xj + (s * FRAME_T) / 2, rail: xj - (s * FRAME_T) / 2 };
      });
      const frameSpacing = (2 * outerJ) / (nFrames - 1);
      const clearSpan = frameSpacing - 2 * FRAME_T;
      const stretcherLen = L - 2 * OVERHANG;

      const parts: Part[] = [];
      const both = <T>(f: (sz: number) => T) => [-1, 1].map(f);

      // --- Kansilaudat ---
      const topY = H - BOARD_T / 2;
      const topZs: { z: number; w: number }[] = [];
      let z0 = -W / 2;
      for (let i = 0; i < layout.count; i++) {
        const w = i === 0 || i === layout.count - 1 ? layout.edgeWidth : BOARD_W;
        topZs.push({ z: z0 + w / 2, w });
        z0 += w + layout.gap;
      }
      const fullTop = topZs.filter((b) => b.w === BOARD_W);
      const edgeTop = topZs.filter((b) => b.w !== BOARD_W);
      parts.push({
        id: 'top-board',
        name: tx.parts.topBoard,
        profileId: '28x95',
        length: L,
        quantity: fullTop.length,
        placements: fullTop.map((b) => box(0, topY, b.z, L, BOARD_T, b.w)),
      });
      if (edgeTop.length) {
        parts.push({
          id: 'top-edge',
          name: tx.parts.topEdge(nf(layout.edgeWidth)),
          profileId: '28x95',
          length: L,
          quantity: edgeTop.length,
          placements: edgeTop.map((b) => box(0, topY, b.z, L, BOARD_T, b.w)),
        });
      }

      // --- Istuinlaudat ---
      const seatZs = Array.from({ length: SEAT_BOARDS }, (_, i) => seatInner + BOARD_W / 2 + i * (BOARD_W + SEAT_GAP));
      parts.push({
        id: 'seat-board',
        name: tx.parts.seatBoard,
        profileId: '28x95',
        length: L,
        quantity: 2 * SEAT_BOARDS,
        placements: both((sz) => seatZs.map((z) => box(0, Hb - BOARD_T / 2, sz * z, L, BOARD_T, BOARD_W))).flat(),
      });

      // --- Kehikot ---
      parts.push({
        id: 'table-leg',
        name: tx.parts.tableLeg,
        profileId: '48x98',
        length: tableLegLen,
        quantity: 2 * nFrames,
        placements: frames.flatMap((f) =>
          both((sz) => box(f.post, tableLegLen / 2, sz * tableLegZ, FRAME_T, tableLegLen, FRAME_H)),
        ),
      });
      parts.push({
        id: 'top-cleat',
        name: tx.parts.topCleat,
        profileId: '48x98',
        length: cleatLen,
        quantity: nFrames,
        placements: frames.map((f) => box(f.rail, cleatY, 0, FRAME_T, FRAME_H, cleatLen)),
      });
      parts.push({
        id: 'bench-beam',
        name: tx.parts.benchBeam,
        profileId: '48x98',
        length: beamLen,
        quantity: nFrames,
        placements: frames.map((f) => box(f.rail, beamY, 0, FRAME_T, FRAME_H, beamLen)),
      });
      parts.push({
        id: 'bench-leg',
        name: tx.parts.benchLeg,
        profileId: '48x98',
        length: benchLegLen,
        quantity: 2 * nFrames,
        placements: frames.flatMap((f) =>
          both((sz) => box(f.post, benchLegLen / 2, sz * benchLegZ, FRAME_T, benchLegLen, FRAME_H)),
        ),
      });

      // --- Keskijuoksu penkkipuiden päällä ---
      parts.push({
        id: 'stretcher',
        name: tx.parts.stretcher,
        profileId: '48x98',
        length: stretcherLen,
        quantity: 1,
        placements: [box(0, benchLegLen + FRAME_T / 2, 0, stretcherLen, FRAME_T, FRAME_H)],
      });

      // --- Kiinnikkeet ---
      const frameScrews = nFrames * 6 * FRAME_SCREWS_PER_JOINT; // 6 risteystä / kehikko
      const stretcherScrews = nFrames * 2;
      const screws80 = frameScrews + stretcherScrews;
      const topScrews = layout.count * nFrames * 2;
      const seatScrews = 2 * SEAT_BOARDS * nFrames * 2;
      const screws50 = topScrews + seatScrews;

      const ctx: PicnicTableTextCtx = {
        mm: nf,
        L,
        W,
        H,
        Hb,
        depth,
        nFrames,
        frameSpacing,
        clearSpan,
        overhang: OVERHANG,
        tableLegLen,
        benchLegLen,
        cleatLen,
        beamLen,
        beamBeyond: (beamLen - cleatLen) / 2,
        stretcherLen,
        topCount: layout.count,
        topFull: fullTop.length,
        topRipped: layout.ripped,
        edgeWidth: layout.edgeWidth,
        topGap: layout.gap,
        seatBoards: 2 * SEAT_BOARDS,
        seatGap: SEAT_GAP,
        seatOffset: SEAT_OFFSET,
        seatDepth: SEAT_W,
        cleatInset: CLEAT_INSET,
        legRoom: H - BOARD_T - Hb,
        frameDiagonal: Math.round(Math.hypot(beamLen, tableLegLen)),
        frameScrews,
        stretcherScrews,
        screws80,
        topScrews,
        seatScrews,
        screws50,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: screws80, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw50(ctx) },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'level', 'sander'];

      // --- Vaiheet ---
      const S = tx.steps;
      const step = (id: keyof typeof S, highlightPartIds: string[], stepToolIds: string[]): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        toolIds: stepToolIds,
      });
      const topIds = edgeTop.length ? ['top-board', 'top-edge'] : ['top-board'];
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('frames', ['table-leg', 'top-cleat', 'bench-beam'], ['tape', 'square', 'pencil', 'drill', 'bits', 'clamps']),
        step('benchLegs', ['bench-leg', 'bench-beam'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('stretcher', ['stretcher', 'bench-beam'], ['tape', 'level', 'square', 'drill', 'bits', 'clamps']),
        step('top', topIds, ['tape', 'pencil', 'drill', 'bits']),
        step('seats', ['seat-board'], ['tape', 'pencil', 'drill', 'bits']),
        step('finish', [...topIds, 'seat-board'], ['sander']),
        step('place', ['table-leg', 'bench-leg'], ['level', 'drill', 'bits']),
      ];

      return {
        parts,
        fasteners,
        toolIds,
        steps,
        overall: { width: L, height: H, depth },
      };
    },
  };
}

/** Suomenkielinen piknikpöytä (testit). */
export const picnicTableModel = createPicnicTableModel('fi');
