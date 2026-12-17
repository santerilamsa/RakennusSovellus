import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { ENTRY_BENCH_TEXTS, type EntryBenchTextCtx } from './entryBench.texts';
import { bestBoardRows } from './storageChest';

// Eteispenkki kenkätilalla: istuintaso, jonka alla on kenkähylly (1–2 tasoa).
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä):
// - 4 jalkaa 48×48 (pituus = istuinkorkeus − istuimen paksuus) istuimen reunasta OVERHANG mm sisään.
// - Jalkojen välissä istuimen alla vyö 22×70: pitkät vyöt (X) ja lyhyet vyöt (Z). Yli SPAN mm:n
//   välein tukea antavat poikkirimat 22×70 pitkien vöiden välissä (yli 450 mm:n jänne ei kanna istujaa).
// - Istuin: 22 mm:n laudat pituussuunnassa tiiviisti vierekkäin (bestBoardRows).
// - Kenkähylly: jokaisella tasolla 22×45 lappeellaan neljä kehysrimaa jalkojen välissä ja poikittaiset
//   tukirimat samoissa kohdissa kuin istuimen poikkirimat. Hyllyn latat 22×70 poikittain (X) rimojen päällä,
//   pienin raoin (kenkien kuivuminen, lika putoaa raosta).
// - Hyllyjen väli: alimman tason yläpinta SHELF_TOP lattiasta; kahdella tasolla vapaa korkeus tasojen
//   yläpuolella on tasan jaettu (vähintään MIN_CLEAR mm), muuten ylempi taso jätetään pois.
// Ruuvit: 5×80 jalan (48) läpi vyön tai riman päähän → 32 mm; 4,5×50 istuinlaudan (22) läpi vyön tai
// poikkiriman yläsyrjään → 28 mm (sama ruuvi tukirimojen päihin etu- ja takarimasta); 4×40 latan (22) läpi rimaan → 18 mm.

const T = 22; // istuimen, vyön ja latan paksuus
const LEG = 48; // jalat 48×48
const APRON_H = 70; // vyön ja poikkiriman leveys
const RAIL_W = 45; // hyllyriman leveys (22×45 lappeellaan)
const SLAT_W = 70; // hyllylatta 22×70
const MAX_GAP = 60; // latan rako enintään (reunimmaiset latat jalkoja vasten)
const OVERHANG = 20; // istuimen ylitys jalan ulkopinnasta
const SPAN = 450; // istuimen ja hyllyn tuen väli enintään
const SHELF_TOP = 70; // alimman hyllyn yläpinta lattiasta
const MIN_CLEAR = 100; // vapaa korkeus kenkien päällä vähintään
const LEVEL_H = T + T; // hyllytason rakennekorkeus (rima + latta)

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Montako hyllytasoa istuinkorkeuteen `seatHeight` mahtuu, kun jokaisen yläpuolelle jää vähintään MIN_CLEAR mm. */
export function maxShelves(seatHeight: number): number {
  const underSeat = seatHeight - T - APRON_H; // vyön alareuna lattiasta
  return underSeat - SHELF_TOP - LEVEL_H >= 2 * MIN_CLEAR ? 2 : 1;
}

/** Latat 22×70 hyllyn leveydelle `span` mm: määrä ja rako, kun reunimmaiset latat ovat jalkoja vasten. */
export function slatLayout(span: number): { count: number; gap: number } {
  let count = Math.max(2, Math.ceil((span + MAX_GAP) / (SLAT_W + MAX_GAP)));
  while (count > 2 && count * SLAT_W > span) count--;
  return { count, gap: (span - count * SLAT_W) / (count - 1) };
}

/** Laudat peräkkäin `start`-kohdasta alkaen (keskipisteet). */
const rowCenters = (start: number, rows: number[]) => {
  let at = start;
  return rows.map((w) => {
    const c = at + w / 2;
    at += w;
    return c;
  });
};

/**
 * Eteispenkki valitulla kielellä. Kieli vaikuttaa vain teksteihin (entryBench.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createEntryBenchModel(lang: Lang = 'fi'): ProjectModel {
  const tx = ENTRY_BENCH_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'entry-bench',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'furniture',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 700, max: 1400, step: 50, default: 1000 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 300, max: 450, step: 10, default: 350 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 400, max: 500, step: 10, default: 450, help: tx.params.heightHelp },
      { id: 'shelves', label: tx.params.shelves, unit: 'kpl', min: 1, max: 2, step: 1, default: 1, help: tx.params.shelvesHelp },
    ],
    build(v) {
      const L = v.length;
      const D = v.depth;
      const H = v.height;
      const requested = Math.min(2, Math.max(1, Math.round(v.shelves ?? 1)));
      const maxS = maxShelves(H);
      const shelves = Math.min(requested, maxS);
      const legLen = H - T;
      const legX = L / 2 - OVERHANG - LEG / 2;
      const legZ = D / 2 - OVERHANG - LEG / 2;
      const longLen = 2 * legX - LEG; // jalkojen sisäpintojen väli X-suunnassa
      const shortLen = 2 * legZ - LEG; // jalkojen sisäpintojen väli Z-suunnassa
      const apronY = legLen - APRON_H / 2;
      const apronBottom = legLen - APRON_H;

      // Poikkirimat jalkaparien välissä: väli enintään SPAN
      const bars = Math.max(0, Math.ceil((2 * legX) / SPAN) - 1);
      const barXs = Array.from({ length: bars }, (_, i) => -legX + ((i + 1) * 2 * legX) / (bars + 1));
      const barLen = 2 * legZ - T; // pitkien vöiden sisäpintojen väli
      const supportLen = 2 * legZ - RAIL_W; // etu- ja takarimojen sisäpintojen väli

      // Hyllytasot: rimojen alareunat lattiasta
      const railBottoms: number[] = [SHELF_TOP - LEVEL_H];
      let clearAbove = apronBottom - SHELF_TOP;
      if (shelves === 2) {
        const c = Math.floor((apronBottom - SHELF_TOP - LEVEL_H) / 2); // vapaa korkeus kummallakin tasolla
        railBottoms.push(SHELF_TOP + c);
        clearAbove = c;
      }
      const shelfTops = railBottoms.map((y) => y + LEVEL_H);
      const railYs = railBottoms.map((y) => y + T / 2);
      const slatYs = railBottoms.map((y) => y + T + T / 2);
      const slatLen = 2 * legX + RAIL_W; // latat ulottuvat lyhyiden rimojen ulkopintoihin
      const slats = slatLayout(shortLen);
      const slatZs = Array.from({ length: slats.count }, (_, i) => -shortLen / 2 + SLAT_W / 2 + i * (SLAT_W + slats.gap));

      const seat = bestBoardRows(D);
      const seatZ = rowCenters(-D / 2, seat.rows);

      const parts: Part[] = [
        {
          id: 'leg',
          name: tx.parts.leg,
          profileId: '48x48',
          length: legLen,
          quantity: 4,
          placements: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(sx * legX, legLen / 2, sz * legZ, LEG, legLen, LEG))),
        },
        { id: 'long-apron', name: tx.parts.longApron, profileId: '22x70', length: longLen, quantity: 2, placements: [-1, 1].map((s) => box(0, apronY, s * legZ, longLen, APRON_H, T)) },
        { id: 'short-apron', name: tx.parts.shortApron, profileId: '22x70', length: shortLen, quantity: 2, placements: [-1, 1].map((s) => box(s * legX, apronY, 0, T, APRON_H, shortLen)) },
      ];
      if (bars > 0)
        parts.push({ id: 'cross-bar', name: tx.parts.crossBar, profileId: '22x70', length: barLen, quantity: bars, placements: barXs.map((x) => box(x, apronY, 0, T, APRON_H, barLen)) });
      parts.push(
        {
          id: 'shelf-long-rail',
          name: tx.parts.shelfLongRail,
          profileId: '22x45',
          length: longLen,
          quantity: 2 * shelves,
          placements: railYs.flatMap((y) => [-1, 1].map((s) => box(0, y, s * legZ, longLen, T, RAIL_W))),
        },
        {
          id: 'shelf-short-rail',
          name: tx.parts.shelfShortRail,
          profileId: '22x45',
          length: shortLen,
          quantity: 2 * shelves,
          placements: railYs.flatMap((y) => [-1, 1].map((s) => box(s * legX, y, 0, RAIL_W, T, shortLen))),
        },
      );
      if (bars > 0)
        parts.push({
          id: 'shelf-support',
          name: tx.parts.shelfSupport,
          profileId: '22x45',
          length: supportLen,
          quantity: bars * shelves,
          placements: railYs.flatMap((y) => barXs.map((x) => box(x, y, 0, RAIL_W, T, supportLen))),
        });
      parts.push(
        {
          id: 'shelf-slat',
          name: tx.parts.slat,
          profileId: '22x70',
          length: slatLen,
          quantity: slats.count * shelves,
          placements: slatYs.flatMap((y) => slatZs.map((z) => box(0, y, z, slatLen, T, SLAT_W))),
        },
        {
          id: 'seat-board',
          name: tx.parts.seat,
          profileId: seat.profile.id,
          length: L,
          quantity: seat.rows.length,
          placements: seat.rows.map((w, i) => box(0, H - T / 2, seatZ[i], L, T, w)),
        },
      );

      const apronScrews = 8 * 2; // 8 vyöliitosta × 2 ruuvia
      const railScrews = shelves * 8; // 8 rimaliitosta / taso × 1 ruuvi
      const barScrews = bars * 2 * 2; // poikkirima: 2 päätä × 2 ruuvia (5×80 vyön läpi)
      const seatScrews = seat.rows.length * (4 + bars); // 2 ruuvia kumpaankin päätyvyöhön + 1 / poikkirima
      const supportScrews = shelves * bars * 2; // hyllytuen päät etu- ja takarimaan
      const slatScrews = shelves * slats.count * (4 + bars); // 2 ruuvia kumpaankin lyhyeen rimaan + 1 / tuki
      const ctx: EntryBenchTextCtx = {
        mm: nf,
        L,
        D,
        H,
        legLen,
        longLen,
        shortLen,
        barLen,
        supportLen,
        slatLen,
        bars,
        shelves,
        requestedShelves: requested,
        shelvesLimited: shelves < requested,
        maxShelves: maxS,
        shelfTops,
        railBottoms,
        clearAbove,
        slats: slats.count,
        slatGap: slats.gap,
        seatBoards: seat.rows.length,
        seatProfile: seat.profile.label,
        apronScrews,
        railScrews,
        barScrews,
        seatScrews,
        supportScrews,
        slatScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-5x80', quantity: apronScrews + railScrews + barScrews, note: tx.notes.frame(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: seatScrews + supportScrews, note: tx.notes.seat(ctx) },
        { fastenerId: 'screw-4x40', quantity: slatScrews, note: tx.notes.slats(ctx) },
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
      const all = parts.map((p) => p.id);
      const has = (id: string) => parts.some((p) => p.id === id);
      const frameParts = ['long-apron', ...(has('cross-bar') ? ['cross-bar'] : []), 'shelf-long-rail', ...(has('shelf-support') ? ['shelf-support'] : [])];
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('ends', ['leg', 'short-apron', 'shelf-short-rail'], ['drill', 'bits', 'square', 'clamps']),
        step('frame', frameParts, ['drill', 'bits', 'square', 'tape', 'clamps']),
        step('shelf', ['shelf-slat'], ['drill', 'bits', 'tape', 'pencil']),
        step('seat', ['seat-board'], ['drill', 'bits', 'tape', 'clamps']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen eteispenkki (testit). */
export const entryBenchModel = createEntryBenchModel('fi');
