import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { formatters, type Lang } from '../i18n/lang';
import { COFFEE_TABLE_TEXTS, type CoffeeTableTextCtx } from './coffeeTable.texts';

// Sohvapöytä.
//
// Rakenne (X = pituus, Y = ylös, Z = leveys, origo lattialla keskellä):
// - Kevyt laudoista tehty runko (ei 48×98-puuta kuten puupöydässä): 22×95-sivulaudat syrjällään.
//   Pitkät sivulaudat koko rungon mittaisia, päätylaudat pitkien väliin. Kansi ylittää rungon
//   OVERHANG mm joka sivulta.
// - Jalat 42×42 (pienet pöydät) tai 48×48 (pituus > 1000 tai leveys > 600) rungon sisänurkissa:
//   jalan yläpää tasan rungon yläreunan kanssa. 4,5×50 sivulaudan (22) läpi jalkaan → 28 mm puuhun,
//   jalkaa on 42/48 mm, joten ruuvi ei tule läpi.
// - Pitkissä pöydissä välijuoksu (22×95), jotta kansilaudoilla on tuki enintään ~800 mm välein.
// - Kansi 22×120- tai 22×145-laudoista pituussuunnassa. Jako valitaan siisteimmäksi: ensisijaisesti
//   kokonaiset laudat 5–10 mm välein, muuten reunalaudat halkaistaan mahdollisimman leveiksi.
//   Reunalaudasta on aina ≥ MIN_EDGE_SUPPORT mm rungon ulkopinnan sisäpuolella: se peittää koko
//   22 mm sivulaudan ja ruuvataan siihen.
// - Valinnainen alataso (lehtihylly): 22×45-juoksut syrjällään päätyjen jalkaparien sisäpintaan,
//   niiden päälle 22×95-rimat pöydän pituussuunnassa jalkojen väliin.

const T = 22; // lautojen paksuus
const APRON_H = 95; // sivulaudat 22×95
const OVERHANG = 20; // kannen ylitys rungosta joka sivulla
const TOP_GAP = 5; // kansilautojen väli vähintään
const MAX_TOP_GAP = 10; // kokonaisten lautojen väli enintään
const MIN_EDGE_SUPPORT = 40; // reunalaudasta vähintään näin paljon rungon ulkopinnan sisäpuolella
const MAX_SUPPORT_SPAN = 800; // kansilautojen tukiväli enintään
const RAIL_H = 45; // alatason juoksut 22×45 syrjällään
const SHELF_RAIL_BOTTOM = 70; // juoksun alareuna lattiasta
const SLAT_W = 95; // alatason rimat 22×95
const SLAT_MIN_GAP = 10; // alatason rimojen väli vähintään
const EDGE_SCREW_SPACING = 300; // reunalaudan ruuvit pitkään sivulautaan enintään näin välein

/** Kansilautavaihtoehdot. */
const TOP_PROFILES = [
  { id: '22x120', width: 120 },
  { id: '22x145', width: 145 },
] as const;

export interface TopLayout {
  profileId: (typeof TOP_PROFILES)[number]['id'];
  boardWidth: number;
  count: number;
  /** Reunalaudan leveys (= boardWidth, jos ei halkaista). */
  edgeWidth: number;
  gap: number;
  ripped: boolean;
}

/**
 * Kansilautojen jako leveydelle `width`. Vaihtoehdot käydään läpi molemmilla lautaleveyksillä:
 * 1. kokonaiset laudat, väli 5–10 mm (pienin väli voittaa);
 * 2. muuten halkaistut reunalaudat (väli ≈ 5 mm), joista valitaan suhteessa levein reunalauta.
 * Reunalaudan pitää aina olla vähintään OVERHANG + MIN_EDGE_SUPPORT leveä.
 */
export function topBoardLayout(width: number): TopLayout {
  const minEdge = OVERHANG + MIN_EDGE_SUPPORT;
  let best: { layout: TopLayout; score: number } | undefined;
  const consider = (layout: TopLayout, score: number) => {
    if (!best || score > best.score + 1e-9) best = { layout, score };
  };
  for (const p of TOP_PROFILES) {
    const bw = p.width;
    for (let n = 3; (n - 2) * bw + (n - 1) * TOP_GAP < width; n++) {
      const wholeGap = (width - n * bw) / (n - 1);
      if (wholeGap >= TOP_GAP - 1e-9 && wholeGap <= MAX_TOP_GAP + 1e-9) {
        consider({ profileId: p.id, boardWidth: bw, count: n, edgeWidth: bw, gap: wholeGap, ripped: false }, 10 - wholeGap + 100);
      }
      const edge = Math.floor((width - (n - 2) * bw - (n - 1) * TOP_GAP) / 2);
      if (edge >= minEdge && edge < bw) {
        const gap = (width - 2 * edge - (n - 2) * bw) / (n - 1);
        consider({ profileId: p.id, boardWidth: bw, count: n, edgeWidth: edge, gap, ripped: true }, edge / bw);
      }
    }
  }
  if (!best) throw new Error(`Kannen jako ei onnistu leveydelle ${width}`);
  return best.layout;
}

/** Kansilautojen välituet (välijuoksut) rungon sisällä. */
export function crossbarCount(frameLength: number): number {
  const segments = Math.max(1, Math.ceil((frameLength - T) / MAX_SUPPORT_SPAN));
  return segments - 1;
}

/** Jalan profiili: 42×42 pienille pöydille, 48×48 isommille. */
export function legSizeFor(length: number, width: number): 42 | 48 {
  return length > 1000 || width > 600 ? 48 : 42;
}

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/**
 * Sohvapöytä valitulla kielellä. Kieli vaikuttaa vain teksteihin (coffeeTable.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createCoffeeTableModel(lang: Lang = 'fi'): ProjectModel {
  const tx = COFFEE_TABLE_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'coffee-table',
    name: tx.name,
    description: tx.description,
    difficulty: 1,
    category: 'furniture',
    params: [
      { id: 'length', label: tx.params.length, unit: 'mm', min: 700, max: 1400, step: 10, default: 1000 },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 400, max: 800, step: 10, default: 550 },
      { id: 'height', label: tx.params.height, unit: 'mm', min: 350, max: 500, step: 10, default: 420 },
      {
        id: 'shelf',
        label: tx.params.shelf,
        unit: 'kpl',
        min: 0,
        max: 1,
        step: 1,
        default: 1,
        help: tx.params.shelfHelp,
      },
    ],
    build(v) {
      const L = v.length;
      const W = v.width;
      const H = v.height;
      const hasShelf = (v.shelf ?? 1) >= 1;

      const top = topBoardLayout(W);
      const legSize = legSizeFor(L, W);
      const legProfileId = legSize === 48 ? '48x48' : '42x42';

      // Rungon ulkomitat
      const Lf = L - 2 * OVERHANG;
      const Wf = W - 2 * OVERHANG;
      const frameTop = H - T;
      const frameY = frameTop - APRON_H / 2;

      const parts: Part[] = [];

      // --- Runko ---
      const longApronLen = Lf;
      const endApronLen = Wf - 2 * T;
      const longZ = Wf / 2 - T / 2;
      const endX = Lf / 2 - T / 2;
      parts.push({
        id: 'apron-long',
        name: tx.parts.apronLong,
        profileId: '22x95',
        length: longApronLen,
        quantity: 2,
        placements: [-1, 1].map((s) => box(0, frameY, s * longZ, longApronLen, APRON_H, T)),
      });
      parts.push({
        id: 'apron-end',
        name: tx.parts.apronEnd,
        profileId: '22x95',
        length: endApronLen,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * endX, frameY, 0, T, APRON_H, endApronLen)),
      });

      const crossbars = crossbarCount(Lf);
      const segments = crossbars + 1;
      const supportSpacing = (Lf - T) / segments;
      if (crossbars > 0) {
        parts.push({
          id: 'crossbar',
          name: tx.parts.crossbar,
          profileId: '22x95',
          length: endApronLen,
          quantity: crossbars,
          placements: Array.from({ length: crossbars }, (_, i) =>
            box(-Lf / 2 + T / 2 + (i + 1) * supportSpacing, frameY, 0, T, APRON_H, endApronLen),
          ),
        });
      }

      // --- Jalat rungon sisänurkissa ---
      const legLen = frameTop;
      const legX = Lf / 2 - T - legSize / 2;
      const legZ = Wf / 2 - T - legSize / 2;
      const legPlacements: Box[] = [];
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) legPlacements.push(box(sx * legX, legLen / 2, sz * legZ, legSize, legLen, legSize));
      }
      parts.push({
        id: 'leg',
        name: tx.parts.leg,
        profileId: legProfileId,
        length: legLen,
        quantity: 4,
        placements: legPlacements,
      });

      // --- Kansi ---
      const topY = H - T / 2;
      const boards: { z: number; w: number }[] = [];
      let zCursor = -W / 2;
      for (let i = 0; i < top.count; i++) {
        const edge = i === 0 || i === top.count - 1;
        const w = edge ? top.edgeWidth : top.boardWidth;
        boards.push({ z: zCursor + w / 2, w });
        zCursor += w + top.gap;
      }
      const fullBoards = top.ripped ? boards.slice(1, -1) : boards;
      parts.push({
        id: 'top-board',
        name: tx.parts.topBoard,
        profileId: top.profileId,
        length: L,
        quantity: fullBoards.length,
        placements: fullBoards.map(({ z }) => box(0, topY, z, L, T, top.boardWidth)),
      });
      if (top.ripped) {
        parts.push({
          id: 'top-edge',
          name: tx.parts.topEdge(nf(top.edgeWidth)),
          profileId: top.profileId,
          length: L,
          quantity: 2,
          placements: [boards[0], boards[boards.length - 1]].map(({ z, w }) => box(0, topY, z, L, T, w)),
        });
      }

      // --- Alataso: juoksut leveyssuunnassa jalkojen sisäpintaan, rimat pituussuunnassa päälle ---
      const legInnerX = legX - legSize / 2;
      const railLen = Wf - 2 * T; // jalkojen ulkoreunasta toiseen
      const railX = legInnerX - T / 2;
      const railY = SHELF_RAIL_BOTTOM + RAIL_H / 2;
      const slatLen = 2 * legInnerX; // jalkojen sisäpinnasta toiseen
      const slatY = SHELF_RAIL_BOTTOM + RAIL_H + T / 2;
      let slats = 0;
      let slatGap = 0;
      if (hasShelf) {
        parts.push({
          id: 'shelf-rail',
          name: tx.parts.shelfRail,
          profileId: '22x45',
          length: railLen,
          quantity: 2,
          placements: [-1, 1].map((s) => box(s * railX, railY, 0, T, RAIL_H, railLen)),
        });
        slats = Math.max(2, Math.floor((railLen + SLAT_MIN_GAP) / (SLAT_W + SLAT_MIN_GAP)));
        slatGap = (railLen - slats * SLAT_W) / (slats - 1);
        parts.push({
          id: 'shelf-slat',
          name: tx.parts.shelfSlat,
          profileId: '22x95',
          length: slatLen,
          quantity: slats,
          placements: Array.from({ length: slats }, (_, i) =>
            box(0, slatY, -railLen / 2 + SLAT_W / 2 + i * (SLAT_W + slatGap), slatLen, T, SLAT_W),
          ),
        });
      }

      // --- Kiinnikkeet ---
      const frameScrews = 4 * 2 + crossbars * 4;
      const legScrews = 4 * 4;
      const railScrews = hasShelf ? 4 * 2 : 0;
      const topScrews = top.count * 2 * (2 + crossbars);
      const edgeScrewsPerSide = Math.max(0, Math.ceil(Lf / EDGE_SCREW_SPACING) - 1);
      const edgeScrews = 2 * edgeScrewsPerSide;
      const slatScrews = slats * 4;
      const ctx: CoffeeTableTextCtx = {
        mm: nf,
        L,
        W,
        H,
        Lf,
        Wf,
        legLen,
        legSize,
        longApronLen,
        endApronLen,
        crossbars,
        supportSpacing,
        maxSupportSpan: MAX_SUPPORT_SPAN,
        diagonal: Math.sqrt(Lf * Lf + Wf * Wf),
        hasShelf,
        railLen,
        shelfRailBottom: SHELF_RAIL_BOTTOM,
        slats,
        slatLen,
        slatGap,
        topProfile: `22×${top.boardWidth}`,
        topCount: top.count,
        ripped: top.ripped,
        edgeWidth: top.edgeWidth,
        gap: top.gap,
        overhang: OVERHANG,
        topScrews,
        edgeScrews,
        slatScrews,
      };

      const fasteners: FastenerUse[] = [
        {
          fastenerId: 'screw-4.5x50',
          quantity: frameScrews + legScrews + railScrews + topScrews + edgeScrews,
          note: tx.notes.screw45(ctx),
        },
        ...(hasShelf ? [{ fastenerId: 'screw-4x40', quantity: slatScrews, note: tx.notes.screw40(ctx) }] : []),
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'sander'];

      // --- Vaiheet ---
      const S = tx.steps;
      const step = (id: keyof typeof S, highlightPartIds: string[], stepToolIds: string[]): BuildStep => ({
        id,
        title: S[id].title,
        text: S[id].text(ctx),
        highlightPartIds,
        toolIds: stepToolIds,
      });
      const topIds = ['top-board', ...(top.ripped ? ['top-edge'] : [])];
      const steps: BuildStep[] = [
        step('cut', parts.map((p) => p.id), ['tape', 'square', 'pencil', 'miter-saw', 'circular-saw']),
        step(
          'frame',
          ['apron-long', 'apron-end', ...(crossbars > 0 ? ['crossbar'] : [])],
          ['tape', 'square', 'drill', 'bits', 'clamps'],
        ),
        step('legs', ['leg'], ['square', 'drill', 'bits', 'clamps']),
        ...(hasShelf ? [step('shelf', ['shelf-rail', 'shelf-slat'], ['tape', 'pencil', 'drill', 'bits', 'clamps'])] : []),
        step('top', topIds, ['circular-saw', 'tape', 'drill', 'bits']),
        step('finish', [...topIds, 'leg'], ['sander', 'tape']),
      ];

      return { parts, fasteners, toolIds, steps, overall: { width: L, height: H, depth: W } };
    },
  };
}

/** Suomenkielinen sohvapöytä (oletus ja testit). */
export const coffeeTableModel = createCoffeeTableModel('fi');
