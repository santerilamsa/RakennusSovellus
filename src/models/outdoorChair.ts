import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { OUTDOOR_CHAIR_TEXTS, type OutdoorChairTextCtx } from './outdoorChair.texts';

// Ulkotuoli: leveä, matala rentoutumistuoli 48×98-kehyksellä ja leveillä käsinojilla.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, etu = +Z, origo lattiatasossa keskellä). Box-malli ei tue
// kallistusta, joten istuin on vaakasuora ja selkänoja pystysuora.
// SW = istuinleveys = jalkojen sisäpintojen väli = istuinrimojen pituus.
// SH = istuimen yläpinta. SD = istuinsyvyys selkälautojen etupinnasta istuimen etureunaan.
// BH = selkänojan korkeus istuimen yläpinnasta.
// - Istuinkehys: kaksi sivupuuta (48×98 syrjällään) jalkojen sisäpintaa vasten koko tuolin syvyydeltä
//   (zb…zf) ja niiden välissä etupoikkipuu (etupinta tasan edessä) ja takapoikkipuu (heti takajalan edessä).
//   Poikkipuut ruuvataan 6×120:lla sivupuiden läpi ennen jalkoja, jolloin jalat peittävät ruuvinkannat.
// - Jalat (48×98) kehyksen ulkopuolella. Ylöspäin käsinojan alapintaan asti. Alatuet jalkojen sisäpinnalla.
// - Selkänojan pystypuut (48×98) istuinkehyksen sivupuiden päällä takajalan sisäpintaa vasten.
//   Niiden välissä ala- ja yläpoikkipuu (48 mm Z-suunnassa, etupinta pystypuiden etupinnan tasalla).
// - Selkälaudat (22×95) pystyssä poikkipuiden edessä, alapää takapoikkipuun päällä.
// - Istuinrimat (28×95) sivupuiden päällä, jalkojen väliin, takimmainen takapoikkipuun päällä.
// - Käsinojat (22×145) jalkojen päällä, sisäsyrjä pystypuuta vasten, edessä ARM_FRONT ylitys.
// Ruuvit (ruostumaton tai kuumasinkitty): 6×120 kehyksen läpi poikkipuiden päihin (72 mm puuhun);
// 5×80 48 mm:n läpi toiseen 48 mm:n puuhun (32 mm, ei läpi) ja käsinojan läpi jalan päähän;
// 4,5×50 rimojen (22/28) läpi kehykseen (22–28 mm puuhun, ei läpi 48/98 mm:n puusta).

export const FRAME_T = 48; // 48×98 paksuus
export const FRAME_W = 98; // 48×98 leveys
const SEAT_T = 28; // istuinrimat 28×95
const BACK_T = 22; // selkälaudat 22×95
const SLAT_W = 95;
const ARM_T = 22; // käsinoja 22×145
const ARM_W = 145;
export const ARM_ABOVE_SEAT = 230; // käsinojan yläpinta istuimen yläpinnasta
const ARM_FRONT = 40; // käsinojan ylitys jalkojen etupinnasta
const STRETCHER_Y = 80; // alatuen alapinta lattiasta
const LOWER_RAIL_ABOVE = 60; // selkänojan alapoikkipuun alapinta istuimen yläpinnasta
const SEAT_MIN_GAP = 6; // istuinrimojen väli vähintään (vesi valuu pois)
const BACK_MIN_GAP = 10; // selkälautojen väli vähintään

/** Rimojen määrä ja väli, kun `span` täytetään reunasta reunaan `SLAT_W`-leveillä rimoilla. */
export function slatLayout(span: number, minGap: number): { count: number; gap: number } {
  const count = Math.max(2, Math.floor((span + minGap) / (SLAT_W + minGap)));
  return { count, gap: (span - count * SLAT_W) / (count - 1) };
}

export const seatSlatLayout = (seatDepth: number) => slatLayout(seatDepth, SEAT_MIN_GAP);
export const backSlatLayout = (seatWidth: number) => slatLayout(seatWidth, BACK_MIN_GAP);

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Ulkotuoli valitulla kielellä. Kieli vaikuttaa vain teksteihin (outdoorChair.texts.ts): laskenta on sama,
 * joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createOutdoorChairModel(lang: Lang = 'fi'): ProjectModel {
  const tx = OUTDOOR_CHAIR_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'outdoor-chair',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'outdoor',
    params: [
      {
        id: 'seatWidth',
        label: tx.params.seatWidth,
        unit: 'mm',
        min: 500,
        max: 700,
        step: 10,
        default: 600,
        help: tx.params.seatWidthHelp,
      },
      {
        id: 'seatHeight',
        label: tx.params.seatHeight,
        unit: 'mm',
        min: 350,
        max: 450,
        step: 10,
        default: 400,
        help: tx.params.seatHeightHelp,
      },
      {
        id: 'seatDepth',
        label: tx.params.seatDepth,
        unit: 'mm',
        min: 450,
        max: 600,
        step: 10,
        default: 520,
        help: tx.params.seatDepthHelp,
      },
      {
        id: 'backHeight',
        label: tx.params.backHeight,
        unit: 'mm',
        min: 450,
        max: 650,
        step: 10,
        default: 550,
        help: tx.params.backHeightHelp,
      },
    ],
    build(v) {
      const SW = v.seatWidth;
      const SH = v.seatHeight;
      const SD = v.seatDepth;
      const BH = v.backHeight;

      const depth = SD + FRAME_W + BACK_T + ARM_FRONT; // takajalan takapinnasta käsinojan etupäähän
      const width = SW + 2 * ARM_W;
      const height = SH + BH;
      const zb = -depth / 2; // takajalkojen takapinta
      const zf = zb + FRAME_W + BACK_T + SD; // jalkojen ja istuimen etureuna
      const backFront = zb + FRAME_W + BACK_T; // selkälautojen etupinta = istuimen takareuna

      const frameTop = SH - SEAT_T; // istuinkehyksen yläpinta
      const frameY = frameTop - FRAME_W / 2;
      const armTop = SH + ARM_ABOVE_SEAT;
      const legH = armTop - ARM_T;
      const innerLen = SW - 2 * FRAME_T; // poikkipuiden pituus
      const railLen = zf - zb; // istuinkehyksen sivupuu ja alatuki
      const uprightLen = BH + SEAT_T; // pystypuu ja selkälauta: kehyksen yläpinnasta selkänojan yläpintaan
      const armLen = depth;

      const sides = [-1, 1];
      const legX = (s: number) => s * (SW / 2 + FRAME_T / 2);
      const innerX = (s: number) => s * (SW / 2 - FRAME_T / 2);

      const parts: Part[] = [];

      // --- Istuinkehys ---
      parts.push({
        id: 'seat-rail',
        name: tx.parts.seatRail,
        profileId: '48x98',
        length: railLen,
        quantity: 2,
        placements: sides.map((s) => box(innerX(s), frameY, (zb + zf) / 2, FRAME_T, FRAME_W, railLen)),
      });
      parts.push({
        id: 'seat-cross',
        name: tx.parts.seatCross,
        profileId: '48x98',
        length: innerLen,
        quantity: 2,
        placements: [zf - FRAME_T / 2, zb + FRAME_W + FRAME_T / 2].map((z) =>
          box(0, frameY, z, innerLen, FRAME_W, FRAME_T),
        ),
      });

      // --- Jalat ja alatuet ---
      parts.push({
        id: 'front-leg',
        name: tx.parts.frontLeg,
        profileId: '48x98',
        length: legH,
        quantity: 2,
        placements: sides.map((s) => box(legX(s), legH / 2, zf - FRAME_W / 2, FRAME_T, legH, FRAME_W)),
      });
      parts.push({
        id: 'rear-leg',
        name: tx.parts.rearLeg,
        profileId: '48x98',
        length: legH,
        quantity: 2,
        placements: sides.map((s) => box(legX(s), legH / 2, zb + FRAME_W / 2, FRAME_T, legH, FRAME_W)),
      });
      parts.push({
        id: 'stretcher',
        name: tx.parts.stretcher,
        profileId: '48x98',
        length: railLen,
        quantity: 2,
        placements: sides.map((s) =>
          box(innerX(s), STRETCHER_Y + FRAME_W / 2, (zb + zf) / 2, FRAME_T, FRAME_W, railLen),
        ),
      });

      // --- Selkänojan kehys ---
      parts.push({
        id: 'back-upright',
        name: tx.parts.backUpright,
        profileId: '48x98',
        length: uprightLen,
        quantity: 2,
        placements: sides.map((s) =>
          box(innerX(s), frameTop + uprightLen / 2, zb + FRAME_W / 2, FRAME_T, uprightLen, FRAME_W),
        ),
      });
      const lowerRailBottom = SH + LOWER_RAIL_ABOVE;
      const upperRailBottom = height - FRAME_W;
      parts.push({
        id: 'back-rail',
        name: tx.parts.backRail,
        profileId: '48x98',
        length: innerLen,
        quantity: 2,
        placements: [lowerRailBottom, upperRailBottom].map((y) =>
          box(0, y + FRAME_W / 2, zb + FRAME_W - FRAME_T / 2, innerLen, FRAME_W, FRAME_T),
        ),
      });

      // --- Selkälaudat ---
      const back = backSlatLayout(SW);
      const backPitch = SLAT_W + back.gap;
      parts.push({
        id: 'back-slat',
        name: tx.parts.backSlat,
        profileId: '22x95',
        length: uprightLen,
        quantity: back.count,
        placements: Array.from({ length: back.count }, (_, i) =>
          box(-SW / 2 + SLAT_W / 2 + i * backPitch, frameTop + uprightLen / 2, backFront - BACK_T / 2, SLAT_W, uprightLen, BACK_T),
        ),
      });

      // --- Istuinrimat ---
      const seat = seatSlatLayout(SD);
      const seatPitch = SLAT_W + seat.gap;
      parts.push({
        id: 'seat-slat',
        name: tx.parts.seatSlat,
        profileId: '28x95',
        length: SW,
        quantity: seat.count,
        placements: Array.from({ length: seat.count }, (_, i) =>
          box(0, SH - SEAT_T / 2, zf - SLAT_W / 2 - i * seatPitch, SW, SEAT_T, SLAT_W),
        ),
      });

      // --- Käsinojat ---
      parts.push({
        id: 'armrest',
        name: tx.parts.armrest,
        profileId: '22x145',
        length: armLen,
        quantity: 2,
        placements: sides.map((s) => box(s * (SW / 2 + ARM_W / 2), armTop - ARM_T / 2, 0, ARM_W, ARM_T, armLen)),
      });

      // --- Kiinnikkeet ---
      const crossScrews = 4 * 2 * 2; // 2 istuinkehyksen + 2 selkänojan poikkipuuta, 2 ruuvia / pää
      const legScrews = 4 * 2; // istuinkehyksen sivupuut jalkoihin
      const stretcherScrews = 4 * 2;
      const uprightScrews = 2 * 3; // takajalan läpi pystypuuhun
      const armScrews = 4 * 2; // käsinojan läpi jalan päähän
      const screws80 = legScrews + stretcherScrews + uprightScrews + armScrews;
      const seatSlatScrews = seat.count * 4;
      const backSlatScrews = back.count * 4;
      const screws50 = seatSlatScrews + backSlatScrews;

      const ctx: OutdoorChairTextCtx = {
        mm: nf,
        SW,
        SH,
        SD,
        BH,
        width,
        depth,
        height,
        legH,
        railLen,
        innerLen,
        uprightLen,
        armLen,
        armAboveSeat: ARM_ABOVE_SEAT,
        armOverhang: ARM_FRONT,
        armOutside: ARM_W - FRAME_T,
        frameTop,
        frameBelowSeat: SEAT_T,
        rearCrossFromBack: FRAME_W,
        stretcherY: STRETCHER_Y,
        stretcherTop: STRETCHER_Y + FRAME_W,
        lowerRailAbove: LOWER_RAIL_ABOVE,
        upperRailFromTop: FRAME_W,
        seatSlats: seat.count,
        seatGap: seat.gap,
        backSlats: back.count,
        backGap: back.gap,
        crossScrews,
        screws80,
        uprightScrews,
        armScrews,
        screws50,
        diagonal: Math.round(Math.hypot(SW, SD + FRAME_W + BACK_T)),
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-6x120', quantity: crossScrews, note: tx.notes.screw120(ctx) },
        { fastenerId: 'screw-5x80', quantity: screws80, note: tx.notes.screw80(ctx) },
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw50(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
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
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('seatFrame', ['seat-rail', 'seat-cross'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('backFrame', ['back-upright', 'back-rail'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('legs', ['front-leg', 'rear-leg', 'stretcher', 'seat-rail'], ['tape', 'square', 'level', 'drill', 'bits', 'clamps']),
        step('mountBack', ['back-upright', 'back-rail', 'rear-leg'], ['square', 'drill', 'bits', 'clamps']),
        step('seatSlats', ['seat-slat'], ['tape', 'pencil', 'drill', 'bits']),
        step('backSlats', ['back-slat'], ['tape', 'pencil', 'drill', 'bits']),
        step('armrests', ['armrest'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('finish', ['armrest', 'seat-slat', 'back-slat'], ['sander']),
      ];

      return {
        parts,
        fasteners,
        toolIds,
        steps,
        overall: { width, height, depth },
      };
    },
  };
}

/** Suomenkielinen ulkotuoli (testit). */
export const outdoorChairModel = createOutdoorChairModel('fi');
