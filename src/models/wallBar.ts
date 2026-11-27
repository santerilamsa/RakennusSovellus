import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { profileById, type LumberProfile } from '../core/materials';
import { formatters, type Lang } from '../i18n/lang';
import { WALL_BAR_TEXTS, type WallBarTextCtx } from './wallBar.texts';

// Seinäbaari: seinään ripustettava pullohylly, jonka alla on viinilasiteline.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta seinää vasten
// z = −syvyys/2). Kaikki laudat 22 mm paksuja.
// - Kaksi sivulautaa koko korkeudelle ja syvyydelle (lappeellaan, 22 mm X-suunnassa). Lauta valitaan
//   kapeimmasta riittävän leveästä profiilista ja halkaistaan tarvittaessa syvyyden levyiseksi.
// - Ylälauta sivujen välissä TOP_INSET mm sivujen yläpään alapuolella, koko syvyydeltä.
// - Ylätakarima (22×95) ylälaudan alla takana seinää vasten. Seinäkiinnitys: 2 ruuvia riman läpi.
// - Pohjalauta (pullohylly) sivujen välissä alhaalla takareunasta reunalautaan (syvyys − 22 mm).
//   Reunalauta (22×120) pohjalaudan edessä: alareuna tasan pohjalaudan alapinnan kanssa.
// - Alatakarima (22×95) pohjalaudan päällä takana seinää vasten.
// - Lasiteline pohjalaudan alla: T-rimat edestä taakse. Jokaisessa 22×70-rima, jonka keskellä
//   22×45-välirima syrjällään. Välirimat pitävät rimojen yläpinnan 45 mm hyllyn alapuolella:
//   lasin jalka liukuu edestä rimojen päälle ja varsi jää rimojen väliseen rakoon.
//   Rakoja = lasipaikkoja, rimoja yksi enemmän. Telineen alapinta on sivujen alapään tasalla.
// Ruuvit: 4,5×50 sivun (22) läpi päätypuuhun → 28 mm puuhun; 4×40 hyllyn tai riman (22) läpi
// välirimaan (45) → 18 mm, ylhäältä ja alhaalta yhteensä 36 < 45, eivät tule läpi.

const T = 22; // kaikkien lautojen paksuus
const TOP_INSET = 20; // ylälaudan yläpinta sivujen yläpään alapuolella
const RAIL_W = 95; // takarimat 22×95
const LIP_H = 120; // reunalauta 22×120
const SLAT_W = 70; // lasiteline-rima 22×70
const SPACER_H = 45; // välirima 22×45 syrjällään
const GLASS_GAP = 18; // rako lasin varrelle
const WALL_SCREW_INSET = 50; // seinäruuvit näin kauas sivulaudan sisäpinnasta
const EDGE_SCREW_SPACING = 200; // reunaruuvien väli enintään

/** Leveät laudat, joista sivut, ylälauta ja pohjalauta tehdään (kapein ensin). */
const BOARD_PROFILE_IDS = ['22x95', '22x120', '22x145', '22x195'];

/** Kapein lautaprofiili, josta saa vähintään `width` mm leveän kappaleen. */
export function boardProfileFor(width: number): LumberProfile {
  const profiles = BOARD_PROFILE_IDS.map((id) => profileById(id)!);
  return profiles.find((p) => p.width >= width) ?? profiles[profiles.length - 1];
}

/** Montako lasipaikkaa mahtuu sivujen väliin (`innerWidth`), kun rimoja on yksi enemmän kuin rakoja. */
export function maxGlasses(innerWidth: number): number {
  return Math.max(0, Math.floor((innerWidth - SLAT_W) / (SLAT_W + GLASS_GAP)));
}

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Seinäbaari valitulla kielellä. Kieli vaikuttaa vain teksteihin (wallBar.texts.ts): laskenta on sama,
 * joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createWallBarModel(lang: Lang = 'fi'): ProjectModel {
  const tx = WALL_BAR_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'wall-bar',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'storage',
    params: [
      { id: 'width', label: tx.params.width, unit: 'mm', min: 400, max: 900, step: 10, default: 500 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 500, max: 1000, step: 10, default: 700 },
      {
        id: 'depth',
        label: tx.params.depth,
        unit: 'mm',
        min: 120,
        max: 195,
        step: 5,
        default: 145,
        help: tx.params.depthHelp,
      },
      {
        id: 'glasses',
        label: tx.params.glasses,
        unit: 'kpl',
        min: 0,
        max: 6,
        step: 1,
        default: 4,
        help: tx.params.glassesHelp,
      },
    ],
    build(v) {
      const W = v.width;
      const H = v.height;
      const D = v.depth;
      const Wi = W - 2 * T; // sivujen väli
      const requestedGlasses = Math.max(0, Math.round(v.glasses ?? 4));
      const maxG = maxGlasses(Wi);
      const glasses = Math.min(requestedGlasses, maxG);
      const glassesLimited = glasses < requestedGlasses;
      const hasRack = glasses > 0;

      const sideProfile = boardProfileFor(D);
      const sideRipped = sideProfile.width > D;
      const shelfDepth = D - T;
      const shelfProfile = boardProfileFor(shelfDepth);
      const shelfRipped = shelfProfile.width > shelfDepth;

      const back = -D / 2;
      const shelfBottom = hasRack ? T + SPACER_H : 0;
      const topTop = H - TOP_INSET;

      const parts: Part[] = [];
      const nfRip = (ripped: boolean, w: number) => (ripped ? nf(w) : undefined);

      // --- Sivut ---
      parts.push({
        id: 'side',
        name: tx.parts.side(nfRip(sideRipped, D)),
        profileId: sideProfile.id,
        length: H,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * (W / 2 - T / 2), H / 2, 0, T, H, D)),
      });

      // --- Ylälauta ja ylätakarima ---
      parts.push({
        id: 'top',
        name: tx.parts.top(nfRip(sideRipped, D)),
        profileId: sideProfile.id,
        length: Wi,
        quantity: 1,
        placements: [box(0, topTop - T / 2, 0, Wi, T, D)],
      });
      const upperRailY = topTop - T - RAIL_W / 2;
      const lowerRailY = shelfBottom + T + RAIL_W / 2;
      parts.push({
        id: 'back-rail',
        name: tx.parts.backRail,
        profileId: '22x95',
        length: Wi,
        quantity: 2,
        placements: [upperRailY, lowerRailY].map((y) => box(0, y, back + T / 2, Wi, RAIL_W, T)),
      });

      // --- Pullohylly ja reunalauta ---
      parts.push({
        id: 'shelf',
        name: tx.parts.shelf(nfRip(shelfRipped, shelfDepth)),
        profileId: shelfProfile.id,
        length: Wi,
        quantity: 1,
        placements: [box(0, shelfBottom + T / 2, back + shelfDepth / 2, Wi, T, shelfDepth)],
      });
      parts.push({
        id: 'lip',
        name: tx.parts.lip,
        profileId: '22x120',
        length: Wi,
        quantity: 1,
        placements: [box(0, shelfBottom + LIP_H / 2, D / 2 - T / 2, Wi, LIP_H, T)],
      });

      // --- Lasiteline: rimat edestä taakse, keskitetty sivujen väliin ---
      const slats = hasRack ? glasses + 1 : 0;
      const pitch = SLAT_W + GLASS_GAP;
      const rackWidth = slats * SLAT_W + glasses * GLASS_GAP;
      const rackOffset = (Wi - rackWidth) / 2; // sivulaudan sisäpinnasta ensimmäisen riman reunaan
      const slatXs = Array.from({ length: slats }, (_, i) => -rackWidth / 2 + SLAT_W / 2 + i * pitch);
      if (hasRack) {
        parts.push({
          id: 'glass-spacer',
          name: tx.parts.glassSpacer,
          profileId: '22x45',
          length: D,
          quantity: slats,
          placements: slatXs.map((x) => box(x, T + SPACER_H / 2, 0, T, SPACER_H, D)),
        });
        parts.push({
          id: 'glass-slat',
          name: tx.parts.glassSlat,
          profileId: '22x70',
          length: D,
          quantity: slats,
          placements: slatXs.map((x) => box(x, T / 2, 0, SLAT_W, T, D)),
        });
      }

      // --- Kiinnikkeet ---
      const edgeScrews = Math.max(2, Math.ceil(Wi / EDGE_SCREW_SPACING));
      const crossParts = 5; // ylälauta, 2 takarimaa, pohjalauta, reunalauta
      const sideScrews = crossParts * 2 * 2;
      const screws50 = sideScrews + 3 * edgeScrews;
      const rackScrews = slats * 4;

      const ctx: WallBarTextCtx = {
        mm: nf,
        W,
        H,
        D,
        Wi,
        sideProfile: sideProfile.label,
        sideRipped,
        shelfProfile: shelfProfile.label,
        shelfRipped,
        shelfDepth,
        topInset: TOP_INSET,
        upperRailTop: TOP_INSET + T,
        upperRailBottom: TOP_INSET + T + RAIL_W,
        railCenterFromTop: Math.round(TOP_INSET + T + RAIL_W / 2),
        shelfBottom,
        lowerRailTop: shelfBottom + T + RAIL_W,
        lipH: LIP_H,
        lipAbove: LIP_H - T,
        bottleSpace: topTop - T - (shelfBottom + T),
        diagonal: Math.round(Math.hypot(W, H)),
        hasRack,
        glasses,
        requestedGlasses,
        maxGlasses: maxG,
        glassesLimited,
        slats,
        slatLen: D,
        gap: GLASS_GAP,
        pitch,
        rackOffset,
        spacerH: SPACER_H,
        edgeScrews,
        sideScrews,
        screws50,
        rackScrews,
        wallScrewInset: WALL_SCREW_INSET,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw45(ctx) },
        ...(hasRack ? [{ fastenerId: 'screw-4x40', quantity: rackScrews, note: tx.notes.screw40(ctx) }] : []),
        { fastenerId: 'screw-5x80', quantity: 2, note: tx.notes.screw80 },
        { fastenerId: 'wall-plug-8', quantity: 2, note: tx.notes.wallPlug },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = [
        'tape',
        'square',
        'pencil',
        'circular-saw',
        'miter-saw',
        'drill',
        'bits',
        'clamps',
        'level',
        'sander',
        'torch',
        'wire-brush',
      ];

      // --- Vaiheet ---
      const S = tx.steps;
      const step = (
        id: keyof typeof S,
        highlightPartIds: string[],
        stepToolIds: string[],
        assemblesPartIds?: string[],
      ): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        ...(assemblesPartIds ? { assemblesPartIds } : {}),
        toolIds: stepToolIds,
      });
      const rackIds = hasRack ? ['glass-slat', 'glass-spacer'] : [];
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['side'], ['tape', 'square', 'pencil'], []),
        step('frame', ['side', 'top', 'back-rail'], ['drill', 'bits', 'clamps', 'square']),
        step('shelf', ['shelf', 'lip', 'back-rail'], ['drill', 'bits', 'clamps', 'tape']),
        ...(hasRack ? [step('rack', rackIds, ['tape', 'pencil', 'drill', 'bits', 'clamps'])] : []),
        step('finish', ['side', 'top', 'lip', ...rackIds], ['sander', 'torch', 'wire-brush']),
        step('mount', ['back-rail'], ['level', 'tape', 'pencil', 'drill', 'bits']),
      ];

      return {
        parts,
        fasteners,
        toolIds,
        steps,
        overall: { width: W, height: H, depth: D },
      };
    },
  };
}

/** Suomenkielinen seinäbaari (testit). */
export const wallBarModel = createWallBarModel('fi');
