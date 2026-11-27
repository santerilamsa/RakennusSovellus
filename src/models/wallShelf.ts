import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { profileById, type LumberProfile } from '../core/materials';
import { formatters, type Lang } from '../i18n/lang';
import { WALL_SHELF_TEXTS, type WallShelfTextCtx } from './wallShelf.texts';

// Seinähylly: avoin, kirjahyllytyyppinen hylly, joka ripustetaan seinään takarimojen läpi.
//
// Rakenne (X = leveys, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta seinää vasten
// z = −syvyys/2). Kaikki laudat 22 mm paksuja.
// - Kaksi sivulautaa koko korkeudelle ja syvyydelle (22×145 tai 22×195, halkaistaan tarvittaessa).
// - 2–5 hyllytasoa sivujen välissä koko syvyydeltä. Alin taso on sivujen alapään ja ylin yläpään
//   tasalla, välitasot jakautuvat tasaisesti. Tasojen väli on vähintään MIN_GAP: jos pyydettyjä tasoja
//   ei mahdu, niitä tehdään vähemmän ja se kerrotaan tekstissä.
// - Ripustusrima (22×95, ahtaissa väleissä 22×70) ylimmän tason alla takana seinää vasten.
//   Korkeassa hyllyssä (≥ TWO_RAILS_FROM) toinen rima alimman tason päällä takana.
// - Taipuma: 22 mm havupuutaso taipuu kirjakuormalla selvästi, kun jänneväli on yli noin 750 mm.
//   Siksi leveydestä DIVIDER_ABOVE alkaen keskelle tulee koko korkeuden pystyjakaja ja tasot tehdään
//   kahtena puolikkaana: jänneväli puolittuu (taipuma ~1/16). Jakaja on syvyydeltään riman edessä
//   (syvyys − 22 mm), joten ripustusrimat jatkuvat yhtenäisinä sen takana ja kiinnittyvät sen takasyrjään.
//   Rimoihin tulee silloin kolmas seinäruuvi jakajan viereen, jolloin kuorma kulkee jakajaa pitkin
//   rimoille ja suoraan seinään. Pelkkä kuormitusraja tekstissä jättäisi leveän hyllyn notkolle.
// Ruuvit 4,5×50: sivun tai jakajan (22) läpi päätypuuhun → 28 mm puuhun; tason läpi riman syrjään;
// riman läpi jakajan takasyrjään.

const T = 22; // kaikkien lautojen paksuus
const MIN_GAP = 120; // tasojen vähimmäisväli (vapaa korkeus)
const WIDE_RAIL_MIN_GAP = 150; // tätä ahtaammassa välissä käytetään kapeampaa rimaa
const TWO_RAILS_FROM = 600; // korkeus, josta alkaen tulee toinen ripustusrima
const DIVIDER_ABOVE = 800; // leveys, jota leveämpään tulee keskijakaja
const WALL_SCREW_INSET = 50; // seinäruuvit näin kauas sivulaudan (tai jakajan) pinnasta
const EDGE_SCREW_SPACING = 200; // tason ja riman välisten ruuvien väli enintään
const LOAD_PER_LEVEL = 15; // suositeltu kuorma kg / taso tasaisesti jaettuna

/** Lautaprofiilit sivuille, tasoille ja jakajalle (kapein ensin). */
const BOARD_PROFILE_IDS = ['22x120', '22x145', '22x195'];

/** Kapein lautaprofiili, josta saa vähintään `width` mm leveän kappaleen. */
export function boardProfileFor(width: number): LumberProfile {
  const profiles = BOARD_PROFILE_IDS.map((id) => profileById(id)!);
  return profiles.find((p) => p.width >= width) ?? profiles[profiles.length - 1];
}

/** Montako tasoa mahtuu korkeuteen `height`, kun tasojen väli on vähintään MIN_GAP (vähintään 2). */
export function maxLevels(height: number): number {
  return Math.max(2, Math.floor((height - T) / (MIN_GAP + T)) + 1);
}

/** Tuleeko keskijakaja (leveys yli DIVIDER_ABOVE). */
export const needsDivider = (width: number) => width > DIVIDER_ABOVE;

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Seinähylly valitulla kielellä. Kieli vaikuttaa vain teksteihin (wallShelf.texts.ts): laskenta on sama,
 * joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createWallShelfModel(lang: Lang = 'fi'): ProjectModel {
  const tx = WALL_SHELF_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'wall-shelf',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'storage',
    params: [
      {
        id: 'width',
        label: tx.params.width,
        unit: 'mm',
        min: 400,
        max: 1200,
        step: 10,
        default: 800,
        help: tx.params.widthHelp,
      },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 300, max: 1200, step: 10, default: 700 },
      {
        id: 'depth',
        label: tx.params.depth,
        unit: 'mm',
        min: 140,
        max: 195,
        step: 5,
        default: 145,
        help: tx.params.depthHelp,
      },
      {
        id: 'levels',
        label: tx.params.levels,
        unit: 'kpl',
        min: 2,
        max: 5,
        step: 1,
        default: 3,
        help: tx.params.levelsHelp,
      },
    ],
    build(v) {
      const W = v.width;
      const H = v.height;
      const D = v.depth;
      const Wi = W - 2 * T; // sivujen väli = ripustusrimojen pituus

      const requestedLevels = Math.min(5, Math.max(2, Math.round(v.levels ?? 3)));
      const maxL = maxLevels(H);
      const levels = Math.min(requestedLevels, maxL);
      const levelsLimited = levels < requestedLevels;
      const pitch = (H - T) / (levels - 1); // tasojen alapintojen väli
      const gap = pitch - T; // vapaa korkeus tasojen välissä
      const levelYs = Array.from({ length: levels }, (_, i) => i * pitch); // tasojen alapinnat

      const hasDivider = needsDivider(W);
      const shelfLen = hasDivider ? (Wi - T) / 2 : Wi;

      const boardProfile = boardProfileFor(D);
      const ripped = boardProfile.width > D;
      const dividerDepth = D - T;
      const dividerProfile = boardProfileFor(dividerDepth);
      const dividerRipped = dividerProfile.width > dividerDepth;

      const railW = gap >= WIDE_RAIL_MIN_GAP ? 95 : 70;
      const railProfileId = railW === 95 ? '22x95' : '22x70';
      const rails = H >= TWO_RAILS_FROM ? 2 : 1;

      const back = -D / 2;
      const parts: Part[] = [];
      const nfRip = (r: boolean, w: number) => (r ? nf(w) : undefined);

      // --- Sivut ---
      parts.push({
        id: 'side',
        name: tx.parts.side(nfRip(ripped, D)),
        profileId: boardProfile.id,
        length: H,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * (W / 2 - T / 2), H / 2, 0, T, H, D)),
      });

      // --- Hyllytasot (keskijakajan kanssa kaksi puolikasta per taso) ---
      const shelfXs = hasDivider ? [-(T / 2 + shelfLen / 2), T / 2 + shelfLen / 2] : [0];
      parts.push({
        id: 'shelf',
        name: tx.parts.shelf(nfRip(ripped, D), hasDivider),
        profileId: boardProfile.id,
        length: shelfLen,
        quantity: levels * shelfXs.length,
        placements: levelYs.flatMap((y) => shelfXs.map((x) => box(x, y + T / 2, 0, shelfLen, T, D))),
      });

      // --- Keskijakaja: koko korkeus, ripustusrimojen edessä ---
      if (hasDivider) {
        parts.push({
          id: 'divider',
          name: tx.parts.divider(nfRip(dividerRipped, dividerDepth)),
          profileId: dividerProfile.id,
          length: H,
          quantity: 1,
          placements: [box(0, H / 2, back + T + dividerDepth / 2, T, H, dividerDepth)],
        });
      }

      // --- Ripustusrimat: ylimmän tason alla ja tarvittaessa alimman tason päällä, takana ---
      const railYs = [H - T - railW / 2, ...(rails === 2 ? [T + railW / 2] : [])];
      parts.push({
        id: 'hanging-rail',
        name: tx.parts.hangingRail,
        profileId: railProfileId,
        length: Wi,
        quantity: rails,
        placements: railYs.map((y) => box(0, y, back + T / 2, Wi, railW, T)),
      });

      // --- Kiinnikkeet ---
      const shelfPieces = levels * shelfXs.length;
      const shelfScrews = shelfPieces * 2 * 2; // 2 ruuvia kumpaankin päähän
      const railEndScrews = rails * 2 * 2;
      const edgeScrews = Math.max(2, Math.ceil(Wi / EDGE_SCREW_SPACING)); // per rima, tason läpi
      const dividerRailScrews = hasDivider ? rails * 2 : 0;
      const screws50 = shelfScrews + railEndScrews + rails * edgeScrews + dividerRailScrews;
      const wallScrewsPerRail = hasDivider ? 3 : 2;
      const wallScrews = rails * wallScrewsPerRail;

      const round = (x: number) => Math.round(x);
      const ctx: WallShelfTextCtx = {
        mm: nf,
        W,
        H,
        D,
        Wi,
        boardProfile: boardProfile.label,
        ripped,
        levels,
        requestedLevels,
        maxLevels: maxL,
        levelsLimited,
        levelMarks: levelYs.map(round),
        pitch: round(pitch),
        gap: round(gap),
        hasDivider,
        shelfLen,
        shelfPieces,
        dividerProfile: dividerProfile.label,
        dividerRipped,
        dividerDepth,
        dividerAbove: DIVIDER_ABOVE,
        rails,
        railProfile: railW === 95 ? '22×95' : '22×70',
        railW,
        railCenterFromTop: round(T + railW / 2),
        lowerRailCenterFromBottom: round(T + railW / 2),
        wallScrewsPerRail,
        wallScrews,
        wallScrewInset: WALL_SCREW_INSET,
        edgeScrews,
        shelfScrews,
        railEndScrews,
        dividerRailScrews,
        screws50,
        loadPerLevel: LOAD_PER_LEVEL,
        diagonal: round(Math.hypot(W, H)),
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw45(ctx) },
        { fastenerId: 'screw-5x80', quantity: wallScrews, note: tx.notes.screw80(ctx) },
        { fastenerId: 'wall-plug-8', quantity: wallScrews, note: tx.notes.wallPlug },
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
      const dividerIds = hasDivider ? ['divider'] : [];
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('mark', ['side', ...dividerIds], ['tape', 'square', 'pencil'], []),
        ...(hasDivider ? [step('divider', ['divider', 'shelf'], ['drill', 'bits', 'clamps', 'square'])] : []),
        step('frame', ['side', 'shelf'], ['drill', 'bits', 'clamps', 'square', 'tape']),
        step('rails', ['hanging-rail', ...dividerIds], ['drill', 'bits', 'clamps']),
        step('finish', ['side', 'shelf', ...dividerIds], ['sander']),
        step('mount', ['hanging-rail'], ['level', 'tape', 'pencil', 'drill', 'bits']),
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

/** Suomenkielinen seinähylly (testit). */
export const wallShelfModel = createWallShelfModel('fi');
