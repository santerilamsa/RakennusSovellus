import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';
import { profileById, type LumberProfile } from '../core/materials';
import { formatters, type Lang } from '../i18n/lang';
import { STORAGE_CHEST_TEXTS, type StorageChestTextCtx } from './storageChest.texts';

// Säilytysarkku: kannellinen puuarkku leluille, tyynyille tai työkaluille.
//
// Rakenne (X = pituus, Y = ylös, Z = leveys, origo lattiatasossa rungon keskellä, takaseinä z = −leveys/2).
// Kaikki laudat 22 mm paksuja.
// - Seinät vaakasuorista laudoista (22×120 tai 22×145, valitaan korkeuden mukaan siistimmän halkaisun
//   perusteella). Etu- ja takaseinän laudat koko pituudelta, päätyseinien laudat niiden väliin.
//   Seinän korkeus = korkeus − kannen paksuus. Kokonaiset laudat alhaalla, halkaistu ylimpänä:
//   jos ylin jäisi alle MIN_ROW mm, kaksi ylintä halkaistaan tasan (kuten pöydän reunalauta).
// - Pohjarimat 42×42 etu- ja takaseinän sisäpintaa vasten lattiatasossa päätyseinien välissä.
// - Pohjalaudat poikittain (Z) pohjarimojen päällä seinien välissä, tiiviisti vierekkäin.
// - Nurkkarimat 42×42 sisänurkissa pohjalautojen päältä seinän yläreunaan. Seinälaudat ruuvataan
//   niihin: 4,5×50 laudan (22) läpi → 28 mm rimaan (42).
// - Kansi laudoista pituussuunnassa (X), ylittää rungon OVERHANG mm päädyistä ja edestä, takana tasan
//   (saranat). Kannen alla 2–3 poikkirimaa 22×70 lappeellaan seinien välissä LID_CLEARANCE mm
//   välyksellä: ne jäykistävät kannen ja pitävät sen paikallaan. 4×40 riman (22) läpi kanteen →
//   18 mm kansilautaan (22), ei tule läpi.

const T = 22; // lautojen paksuus
const POST = 42; // nurkka- ja pohjarimat 42×42
const MIN_ROW = 60; // halkaistu lauta vähintään
const OVERHANG = 10; // kannen ylitys päädyistä ja edestä
const LID_BATTEN_W = 70; // kannen poikkirima 22×70
const LID_CLEARANCE = 3; // poikkiriman välys seiniin
const LID_BATTEN_GAP = 20; // poikkiriman väli nurkkarimasta
const LONG_LID = 900; // tätä pidempään kanteen kolmas poikkirima keskelle
const HINGE_INSET = 100; // saranan keskikohta kannen päästä
const EDGE_SCREW_SPACING = 200; // pohjarimaruuvien väli enintään

/** Lautaprofiilit seinille, pohjalle ja kannelle. */
const BOARD_PROFILE_IDS = ['22x120', '22x145'];

/**
 * Lautarivit, joilla `total` täyttyy: kokonaiset laudat ensin, halkaistu viimeisenä. Jos viimeinen jäisi
 * alle MIN_ROW, kaksi viimeistä halkaistaan tasan (kokonaisiksi millimetreiksi).
 */
export function boardRows(total: number, boardW: number): number[] {
  const n = Math.max(1, Math.ceil(total / boardW - 1e-9));
  if (n === 1) return [total];
  const last = total - (n - 1) * boardW;
  if (last >= MIN_ROW) return [...Array<number>(n - 1).fill(boardW), last];
  const a = Math.floor((boardW + last) / 2);
  return [...Array<number>(n - 2).fill(boardW), a, boardW + last - a];
}

/** Profiili, jolla kapein lautarivi on levein (siistein halkaisu). Tasapelissä 22×120. */
export function bestBoardRows(total: number): { profile: LumberProfile; rows: number[] } {
  let best: { profile: LumberProfile; rows: number[] } | undefined;
  for (const id of BOARD_PROFILE_IDS) {
    const profile = profileById(id)!;
    const rows = boardRows(total, profile.width);
    if (!best || Math.min(...rows) > Math.min(...best.rows)) best = { profile, rows };
  }
  return best!;
}

/** Kannen poikkirimojen määrä kannen pituuden mukaan. */
export const lidBattenCount = (length: number) => (length > LONG_LID ? 3 : 2);

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({ x, y, z, sx, sy, sz });

/** Rivien alkukohdat: `start` + edellisten rivien leveydet. */
const offsets = (start: number, rows: number[]) => rows.map((_, i) => start + rows.slice(0, i).reduce((s, w) => s + w, 0));

/**
 * Säilytysarkku valitulla kielellä. Kieli vaikuttaa vain teksteihin (storageChest.texts.ts): laskenta on
 * sama, joten osat, mitat ja määrät ovat identtiset kaikilla kielillä.
 */
export function createStorageChestModel(lang: Lang = 'fi'): ProjectModel {
  const tx = STORAGE_CHEST_TEXTS[lang];
  const nf = formatters(lang).num;
  return {
    id: 'storage-chest',
    name: tx.name,
    description: tx.description,
    difficulty: 2,
    category: 'storage',
    params: [
      {
        id: 'length',
        label: tx.params.length,
        unit: 'mm',
        min: 600,
        max: 1200,
        step: 10,
        default: 800,
        help: tx.params.sizeHelp,
      },
      { id: 'width', label: tx.params.width, unit: 'mm', min: 350, max: 600, step: 10, default: 450 },
      {
        id: 'height',
        label: tx.params.height,
        unit: 'mm',
        min: 350,
        max: 600,
        step: 10,
        default: 450,
        help: tx.params.heightHelp,
      },
    ],
    build(v) {
      const L = v.length;
      const W = v.width;
      const H = v.height;
      const Hw = H - T; // seinän korkeus = kannen alapinta
      const Li = L - 2 * T; // päätyseinien väli
      const Wi = W - 2 * T; // etu- ja takaseinän väli = päätyseinän laudan pituus
      const back = -W / 2;
      const postX = L / 2 - T - POST / 2;
      const postZ = W / 2 - T - POST / 2;
      const bottomTop = POST + T; // pohjalautojen yläpinta
      const postLen = Hw - bottomTop;

      const wall = bestBoardRows(Hw);
      const bottom = bestBoardRows(Li);
      const lidLen = L + 2 * OVERHANG;
      const lidDepth = W + OVERHANG;
      const lid = bestBoardRows(lidDepth);

      const parts: Part[] = [];
      const ripWidths = (rows: number[], boardW: number) => [...new Set(rows.filter((w) => w < boardW))];
      const ripNames = (widths: number[]) => widths.map((w) => nf(w));

      /** Lisää kokonaiset ja halkaistut lautarivit omiksi osikseen. */
      const pushRows = (
        id: string,
        profile: LumberProfile,
        rows: number[],
        length: number,
        names: { full: string; rip: (w: string[]) => string },
        place: (start: number, w: number) => Box[],
        start: number,
      ) => {
        const starts = offsets(start, rows);
        const full = rows.flatMap((w, i) => (w === profile.width ? place(starts[i], w) : []));
        const rip = rows.flatMap((w, i) => (w < profile.width ? place(starts[i], w) : []));
        if (full.length) {
          parts.push({ id, name: names.full, profileId: profile.id, length, quantity: full.length, placements: full });
        }
        if (rip.length) {
          parts.push({
            id: `${id}-rip`,
            name: names.rip(ripNames(ripWidths(rows, profile.width))),
            profileId: profile.id,
            length,
            quantity: rip.length,
            placements: rip,
          });
        }
      };

      // --- Seinät ---
      pushRows(
        'long-wall',
        wall.profile,
        wall.rows,
        L,
        { full: tx.parts.longWall, rip: tx.parts.longWallRip },
        (y, w) => [-1, 1].map((s) => box(0, y + w / 2, s * (W / 2 - T / 2), L, w, T)),
        0,
      );
      pushRows(
        'end-wall',
        wall.profile,
        wall.rows,
        Wi,
        { full: tx.parts.endWall, rip: tx.parts.endWallRip },
        (y, w) => [-1, 1].map((s) => box(s * (L / 2 - T / 2), y + w / 2, 0, T, w, Wi)),
        0,
      );

      // --- Pohjarimat, pohjalaudat ja nurkkarimat ---
      parts.push({
        id: 'bottom-batten',
        name: tx.parts.bottomBatten,
        profileId: '42x42',
        length: Li,
        quantity: 2,
        placements: [-1, 1].map((s) => box(0, POST / 2, s * postZ, Li, POST, POST)),
      });
      pushRows(
        'bottom-board',
        bottom.profile,
        bottom.rows,
        Wi,
        { full: tx.parts.bottomBoard, rip: tx.parts.bottomBoardRip },
        (x, w) => [box(x + w / 2, POST + T / 2, 0, w, T, Wi)],
        -Li / 2,
      );
      parts.push({
        id: 'corner-post',
        name: tx.parts.cornerPost,
        profileId: '42x42',
        length: postLen,
        quantity: 4,
        placements: [-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => box(sx * postX, bottomTop + postLen / 2, sz * postZ, POST, postLen, POST)),
        ),
      });

      // --- Kansi: laudat takaa eteen, halkaistu edessä ---
      pushRows(
        'lid-board',
        lid.profile,
        lid.rows,
        lidLen,
        { full: tx.parts.lidBoard, rip: tx.parts.lidBoardRip },
        (z, w) => [box(0, Hw + T / 2, z + w / 2, lidLen, T, w)],
        back,
      );
      const lidBattens = lidBattenCount(L);
      const lidBattenLen = Wi - 2 * LID_CLEARANCE;
      const outerBattenX = Li / 2 - POST - LID_BATTEN_GAP - LID_BATTEN_W / 2;
      const lidBattenXs = lidBattens === 3 ? [-outerBattenX, 0, outerBattenX] : [-outerBattenX, outerBattenX];
      parts.push({
        id: 'lid-batten',
        name: tx.parts.lidBatten,
        profileId: '22x70',
        length: lidBattenLen,
        quantity: lidBattens,
        placements: lidBattenXs.map((x) => box(x, Hw - T / 2, 0, LID_BATTEN_W, T, lidBattenLen)),
      });

      // --- Kiinnikkeet ---
      const wallRows = wall.rows.length;
      const wallScrews = 4 * wallRows * 2 * 2; // 4 seinää × rivit × 2 päätä × 2 ruuvia
      const battenScrewsPerSide = Math.ceil(Li / EDGE_SCREW_SPACING) + 1;
      const battenScrews = 2 * battenScrewsPerSide + 4; // seinien läpi + päätyjen läpi rimojen päihin
      const screws50 = wallScrews + battenScrews;
      const bottomScrews = bottom.rows.length * 2 * 2;
      const lidScrews = lid.rows.length * lidBattens * 2;
      const screws40 = bottomScrews + lidScrews;

      const ripText = (rows: number[], boardW: number) => {
        const r = ripWidths(rows, boardW);
        return r.length ? ripNames(r) : undefined;
      };

      const ctx: StorageChestTextCtx = {
        mm: nf,
        L,
        W,
        H,
        Hw,
        Li,
        Wi,
        wallProfile: wall.profile.label,
        wallRows,
        wallRip: ripText(wall.rows, wall.profile.width),
        bottomProfile: bottom.profile.label,
        bottomRows: bottom.rows.length,
        bottomRip: ripText(bottom.rows, bottom.profile.width),
        lidProfile: lid.profile.label,
        lidRows: lid.rows.length,
        lidRip: ripText(lid.rows, lid.profile.width),
        lidLen,
        lidDepth,
        overhang: OVERHANG,
        postLen,
        bottomTop,
        lidBattens,
        lidBattenLen,
        lidBattenInset: OVERHANG + T + POST + LID_BATTEN_GAP,
        clearance: LID_CLEARANCE,
        hingeInset: HINGE_INSET,
        innerHeight: Hw - bottomTop,
        diagonal: Math.round(Math.hypot(L, W)),
        wallScrews,
        battenScrews,
        battenScrewsPerSide,
        screws50,
        bottomScrews,
        lidScrews,
        screws40,
      };

      const fasteners: FastenerUse[] = [
        { fastenerId: 'screw-4.5x50', quantity: screws50, note: tx.notes.screw45(ctx) },
        { fastenerId: 'screw-4x40', quantity: screws40, note: tx.notes.screw40(ctx) },
        { fastenerId: 'hinge-60', quantity: 2, note: tx.notes.hinge },
        { fastenerId: 'lid-stay', quantity: 1, note: tx.notes.lidStay },
        { fastenerId: 'glue-wood', quantity: 1, note: tx.notes.glue },
      ];

      const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'sander'];

      // --- Vaiheet ---
      const has = (id: string) => parts.some((p) => p.id === id);
      const ids = (...base: string[]) => base.flatMap((id) => [id, `${id}-rip`]).filter(has);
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
        step('ends', [...ids('end-wall'), 'corner-post'], ['tape', 'square', 'pencil', 'drill', 'bits', 'clamps']),
        step('walls', [...ids('long-wall'), 'corner-post'], ['tape', 'square', 'drill', 'bits', 'clamps']),
        step('bottom', ['bottom-batten', ...ids('bottom-board')], ['tape', 'pencil', 'drill', 'bits', 'clamps']),
        step('lid', [...ids('lid-board'), 'lid-batten'], ['tape', 'square', 'pencil', 'drill', 'bits', 'clamps']),
        step('hinges', [...ids('lid-board'), ...ids('long-wall')], ['tape', 'pencil', 'drill', 'bits']),
        step('finish', [...ids('lid-board', 'long-wall', 'end-wall')], ['sander']),
      ];

      return {
        parts,
        fasteners,
        toolIds,
        steps,
        overall: { width: lidLen, height: H, depth: lidDepth },
      };
    },
  };
}

/** Suomenkielinen säilytysarkku (testit). */
export const storageChestModel = createStorageChestModel('fi');
