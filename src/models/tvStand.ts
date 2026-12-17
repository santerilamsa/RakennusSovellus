import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { TV_STAND_TEXTS, type TvStandTextCtx } from './tvStand.texts';
import { bestBoardRows } from './storageChest';

// TV-taso: matala avohyllyinen taso, jossa on kansi, pohja, päätysivut ja väliseinät.
//
// Rakenne (X = pituus, Y = ylös, Z = syvyys, origo lattiatasossa keskellä, takapinta z = −syvyys/2).
// Kaikki laudat 22 mm paksuja.
// - Pohja ja kansi: laudat pituussuunnassa tiiviisti vierekkäin koko pituudelle (bestBoardRows).
// - Päätysivut ja väliseinät: pohjan ja kannen välissä pystypaneeleina, jotka liimataan vaakasuorista
//   laudoista (laudan pituus = syvyys). Päätysivut ovat koko syvyyden, väliseinät 22 mm matalammat,
//   jotta takarima mahtuu niiden taakse.
// - Kaksi takarimaa 22×70 (ylhäällä kannen alla ja alhaalla pohjan päällä) sivujen välissä. Ne jäykistävät
//   rungon kiertymistä vastaan ja pitävät väliseinät paikoillaan.
// - Väliseinien määrä rajataan niin, että aukon vapaa leveys on MIN_CLEAR…MAX_CLEAR mm: leveä aukko
//   notkistaisi kannen, kapeaan ei mahdu laite.
// Ruuvit: 4,5×50 kannen tai pohjan (22) läpi paneelin päätyyn → 28 mm; 4×40 takariman (22) läpi
// väliseinän takasyrjään ja kannen läpi riman yläsyrjään → 18 mm.

const T = 22; // lautojen paksuus
const RAIL_H = 70; // takarima 22×70
const MIN_CLEAR = 250; // aukon vapaa leveys vähintään
const MAX_CLEAR = 600; // aukon vapaa leveys enintään
const SCREW_PITCH = 150; // paneelin päätyruuvien väli enintään
const RAIL_SCREW_PITCH = 300; // takariman ruuvien väli enintään

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Väliseinien alin ja ylin sallittu määrä pituudelle `length`. */
export function dividerLimits(length: number): { min: number; max: number } {
  const inner = length - 2 * T;
  const min = Math.max(1, Math.ceil((inner + T) / (MAX_CLEAR + T)) - 1);
  const max = Math.max(min, Math.floor((inner + T) / (MIN_CLEAR + T)) - 1);
  return { min, max };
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
 * TV-taso valitulla kielellä. Kieli vaikuttaa vain teksteihin (tvStand.texts.ts): osat, mitat
 * ja määrät ovat samat kaikilla kielillä.
 */
export function createTvStandModel(lang: Lang = 'fi'): ProjectModel {
  const tx = TV_STAND_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'tv-stand',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'furniture',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 800, max: 2000, step: 50, default: 1400 },
      { id: 'depth', label: tx.params.depth, unit: 'mm', min: 300, max: 500, step: 10, default: 400 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 350, max: 600, step: 10, default: 450 },
      { id: 'dividers', label: tx.params.dividers, unit: 'kpl', min: 1, max: 4, step: 1, default: 2, help: tx.params.dividersHelp },
    ],
    build(v) {
      const L = v.length;
      const D = v.depth;
      const H = v.height;
      const Li = L - 2 * T; // päätysivujen väli
      const requested = Math.min(4, Math.max(1, Math.round(v.dividers ?? 2)));
      const limits = dividerLimits(L);
      const dividers = Math.min(limits.max, Math.max(limits.min, requested));
      const bays = dividers + 1;
      const clear = (Li - dividers * T) / bays; // aukon vapaa leveys
      const panelH = H - 2 * T; // paneelin korkeus pohjan ja kannen välissä
      const dividerD = D - T; // väliseinän syvyys

      const base = bestBoardRows(D); // pohja ja kansi
      const panel = bestBoardRows(panelH); // paneelilaudat
      const baseZ = rowCenters(-D / 2, base.rows);
      const panelY = rowCenters(T, panel.rows);
      const dividerXs = Array.from({ length: dividers }, (_, i) => -Li / 2 + (i + 1) * clear + i * T + T / 2);

      const parts: Part[] = [
        {
          id: 'bottom-board',
          name: tx.parts.bottom,
          profileId: base.profile.id,
          length: L,
          quantity: base.rows.length,
          placements: base.rows.map((w, i) => box(0, T / 2, baseZ[i], L, T, w)),
        },
        {
          id: 'side-board',
          name: tx.parts.side,
          profileId: panel.profile.id,
          length: D,
          quantity: 2 * panel.rows.length,
          placements: [-1, 1].flatMap((sx) => panel.rows.map((w, i) => box(sx * (L / 2 - T / 2), panelY[i], 0, T, w, D))),
        },
        {
          id: 'divider-board',
          name: tx.parts.divider,
          profileId: panel.profile.id,
          length: dividerD,
          quantity: dividers * panel.rows.length,
          placements: dividerXs.flatMap((x) => panel.rows.map((w, i) => box(x, panelY[i], T / 2, T, w, dividerD))),
        },
        {
          id: 'back-rail',
          name: tx.parts.backRail,
          profileId: '22x70',
          length: Li,
          quantity: 2,
          placements: [T + RAIL_H / 2, H - T - RAIL_H / 2].map((y) => box(0, y, -D / 2 + T / 2, Li, RAIL_H, T)),
        },
        {
          id: 'top-board',
          name: tx.parts.top,
          profileId: base.profile.id,
          length: L,
          quantity: base.rows.length,
          placements: base.rows.map((w, i) => box(0, H - T / 2, baseZ[i], L, T, w)),
        },
      ];

      const panels = dividers + 2;
      const perEnd = Math.ceil(D / SCREW_PITCH);
      const panelScrews = panels * 2 * perEnd;
      const railEndScrews = 2 * 2 * 2; // 2 rimaa × 2 päätä × 2 ruuvia
      const railDividerScrews = dividers * 2; // yksi ruuvi riman ja väliseinän liitokseen
      const railTopScrews = 2 * (Math.ceil(Li / RAIL_SCREW_PITCH) + 1);
      const ctx: TvStandTextCtx = {
        mm: nf,
        L,
        D,
        H,
        Li,
        dividers,
        requestedDividers: requested,
        minDividers: limits.min,
        maxDividers: limits.max,
        dividersAdjusted: dividers !== requested,
        bays,
        clear,
        panelH,
        dividerD,
        baseBoards: base.rows.length,
        baseProfile: base.profile.label,
        panelBoards: panel.rows.length,
        panelProfile: panel.profile.label,
        panelCount: panels,
        panelScrews,
        railEndScrews,
        railDividerScrews,
        railTopScrews,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: panelScrews + railEndScrews, note: tx.notes.panels(ctx) },
        { fastenerId: 'screw-4x40', quantity: railDividerScrews + railTopScrews, note: tx.notes.rails(ctx) },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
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
      const all = parts.map((p) => p.id);
      const steps: BuildStep[] = [
        step('cut', all, ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw']),
        step('panels', ['side-board', 'divider-board'], ['clamps', 'tape', 'square']),
        step('carcass', ['bottom-board', 'side-board', 'divider-board', 'back-rail'], ['drill', 'bits', 'square', 'clamps', 'tape']),
        step('top', ['top-board'], ['drill', 'bits', 'tape', 'level']),
        step('finish', all, ['sander'], []),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: D } };
    },
  };
}

/** Suomenkielinen TV-taso (testit). */
export const tvStandModel = createTvStandModel('fi');
