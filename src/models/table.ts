import type { Box, BuildStep, FastenerUse, Part, ProjectModel } from '../core/types';

// Puupöytä.
//
// Rakenne (X = pituus, Y = ylös, Z = leveys, origo lattialla keskellä):
// - Runko 48×98 lappeellaan pystyssä: pitkät sivupuut koko rungon mittaisia, lyhyet päätypuut
//   pitkien väliin. Runko ruuvataan pitkien sivupuiden läpi päätypuiden syrjään.
// - Jalat 48×98 rungon sisänurkissa (98 mm leveyssuunnassa): leveä 98 mm kylki päätypuuta vasten,
//   kapea 48 mm syrjä pitkää sivupuuta vasten. 6×120 menee pitkän sivupuun läpi jalan syrjään
//   (jalkaa 98 mm syvyydeltä → 72 mm puuhun, ei läpi), 5×80 päätypuun läpi jalan kylkeen
//   (jalkaa 48 mm syvyydeltä → 32 mm puuhun, ei läpi).
// - Pitkissä pöydissä rungon sisään välijuoksut, jotta kansilaudoilla on tuki enintään ~800 mm välein.
// - Kansi 22×120-laudoista pöydän pituussuunnassa 5 mm välein. Reunimmaiset laudat halkaistaan,
//   jotta kansi on täsmälleen annetun levyinen. Kansi ylittää rungon joka sivulta `overhang` verran,
//   mutta reunalaudasta on aina ≥ 40 mm rungon päällä (ks. topBoardLayout: tarvittaessa yksi lauta
//   vähemmän ja väli ≤ 10 mm, muuten ylitystä rajataan).
// - Valinnainen alahylly: 48×98-hyllyjuoksut päätyjen jalkaparien sisäpintaan ja niiden päälle
//   22×120-rimat pöydän pituussuunnassa.

const BOARD_T = 22; // kansilaudan paksuus
const BOARD_W = 120; // kansilaudan leveys
const TOP_GAP = 5; // kansilautojen väli (tavoite)
const MAX_TOP_GAP = 10; // kansilautojen väli enintään, jos lautamäärää vähennetään
const MIN_EDGE_SUPPORT = 40; // reunalaudasta vähintään näin paljon rungon päällä
const FRAME_T = 48; // 48×98: paksuus
const FRAME_H = 98; // 48×98: leveys
const MAX_SUPPORT_SPAN = 800; // kansilautojen tukiväli enintään
const SHELF_RAIL_BOTTOM = 150; // hyllyjuoksun alareuna lattiasta
const SHELF_MIN_GAP = 10; // hyllyrimojen väli vähintään

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Box => ({
  x,
  y,
  z,
  sx,
  sy,
  sz,
});

/** Mitta tekstiin: kokonaisluku tai yksi desimaali pilkulla. */
const mm = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',');
};

/** Lautajako annetulla lautamäärällä: reunalauta mahdollisimman leveä, välit ≥ 5 mm tasan. */
function layoutWithCount(width: number, count: number) {
  // Reunalaudan leveys kokonaisiksi millimetreiksi, välit jakavat loput tasan (≥ 5 mm).
  const edgeWidth = Math.min(
    BOARD_W,
    Math.floor((width - (count - 2) * BOARD_W - (count - 1) * TOP_GAP) / 2),
  );
  const gap = (width - 2 * edgeWidth - (count - 2) * BOARD_W) / (count - 1);
  return { count, edgeWidth, gap };
}

/**
 * Kansilautojen jako: kokonaiset laudat + kaksi halkaistua reunalautaa.
 *
 * Reunalaudasta on rungon päällä `edgeWidth − overhang` mm, ja sen pitää olla vähintään
 * MIN_EDGE_SUPPORT, jotta laudan voi ruuvata runkoon. Järjestys:
 * 1. tavallinen jako (väli 5 mm), jos reunalauta saa tuen;
 * 2. muuten yksi lauta vähemmän, jos väli pysyy enintään MAX_TOP_GAP;
 * 3. muuten tavallinen jako ja ylitystä rajataan (`overhang` = edgeWidth − MIN_EDGE_SUPPORT).
 * Palauttaa käytetyn ylityksen ja tiedon, rajattiinko sitä.
 */
export function topBoardLayout(width: number, overhang = 0) {
  const count = Math.max(3, Math.ceil((width + TOP_GAP) / (BOARD_W + TOP_GAP)));
  const base = layoutWithCount(width, count);
  if (base.edgeWidth - overhang >= MIN_EDGE_SUPPORT) {
    return { ...base, overhang, overhangLimited: false };
  }
  if (count > 3) {
    const fewer = layoutWithCount(width, count - 1);
    if (fewer.edgeWidth - overhang >= MIN_EDGE_SUPPORT && fewer.gap <= MAX_TOP_GAP + 1e-9) {
      return { ...fewer, overhang, overhangLimited: false };
    }
  }
  return {
    ...base,
    overhang: Math.max(0, base.edgeWidth - MIN_EDGE_SUPPORT),
    overhangLimited: true,
  };
}

/** Kansilautojen välituet (välijuoksut) rungon sisällä. */
export function crossbarCount(frameLength: number): number {
  const segments = Math.max(1, Math.ceil((frameLength - FRAME_T) / MAX_SUPPORT_SPAN));
  return segments - 1;
}

export const tableModel: ProjectModel = {
  id: 'table',
  name: 'Puupöytä',
  description:
    'Tukeva peruspöytä: 48×98-runko ja -jalat, 22×120-lautakansi. Valinnaisena alahylly.',
  difficulty: 1,
  category: 'outdoor',
  params: [
    { id: 'length', label: 'Pituus', unit: 'mm', min: 800, max: 2400, step: 10, default: 1600 },
    { id: 'width', label: 'Leveys', unit: 'mm', min: 500, max: 1000, step: 10, default: 800 },
    { id: 'height', label: 'Korkeus', unit: 'mm', min: 600, max: 1000, step: 10, default: 750 },
    {
      id: 'overhang',
      label: 'Kannen ylitys',
      unit: 'mm',
      min: 0,
      max: 60,
      step: 5,
      default: 30,
      help: 'Kuinka paljon kansi ulottuu rungon ulkopuolelle joka sivulla.',
    },
    {
      id: 'shelf',
      label: 'Alahylly',
      unit: 'kpl',
      min: 0,
      max: 1,
      step: 1,
      default: 0,
      help: '1 = lisää rimahylly jalkojen väliin lähelle lattiaa.',
    },
  ],
  build(v) {
    const L = v.length;
    const W = v.width;
    const H = v.height;
    const requestedOverhang = v.overhang ?? 30;
    const hasShelf = (v.shelf ?? 0) >= 1;

    // Kannen jako ratkaisee käytetyn ylityksen: reunalaudan alle jää aina ≥ 40 mm runkoa.
    const top = topBoardLayout(W, requestedOverhang);
    const o = top.overhang;

    // Rungon ulkomitat
    const Lf = L - 2 * o;
    const Wf = W - 2 * o;
    const frameTop = H - BOARD_T;
    const frameY = frameTop - FRAME_H / 2;

    const parts: Part[] = [];

    // --- Runko ---
    const longApronLen = Lf;
    const shortApronLen = Wf - 2 * FRAME_T;
    const longZ = Wf / 2 - FRAME_T / 2;
    const shortX = Lf / 2 - FRAME_T / 2;
    parts.push({
      id: 'apron-long',
      name: 'Pitkä sivupuu',
      profileId: '48x98',
      length: longApronLen,
      quantity: 2,
      placements: [-1, 1].map((s) => box(0, frameY, s * longZ, longApronLen, FRAME_H, FRAME_T)),
    });
    parts.push({
      id: 'apron-short',
      name: 'Päätypuu',
      profileId: '48x98',
      length: shortApronLen,
      quantity: 2,
      placements: [-1, 1].map((s) => box(s * shortX, frameY, 0, FRAME_T, FRAME_H, shortApronLen)),
    });

    const crossbars = crossbarCount(Lf);
    const segments = crossbars + 1;
    const supportSpacing = (Lf - FRAME_T) / segments;
    const crossbarXs = Array.from(
      { length: crossbars },
      (_, i) => -Lf / 2 + FRAME_T / 2 + (i + 1) * supportSpacing,
    );
    if (crossbars > 0) {
      parts.push({
        id: 'crossbar',
        name: 'Välijuoksu',
        profileId: '48x98',
        length: shortApronLen,
        quantity: crossbars,
        placements: crossbarXs.map((x) => box(x, frameY, 0, FRAME_T, FRAME_H, shortApronLen)),
      });
    }

    // --- Jalat rungon sisänurkissa: 48 mm X-suunnassa, 98 mm Z-suunnassa ---
    const legLen = frameTop;
    const legX = Lf / 2 - FRAME_T - FRAME_T / 2;
    const legZ = Wf / 2 - FRAME_T - FRAME_H / 2;
    const legPlacements: Box[] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        legPlacements.push(box(sx * legX, legLen / 2, sz * legZ, FRAME_T, legLen, FRAME_H));
      }
    }
    parts.push({
      id: 'leg',
      name: 'Jalka',
      profileId: '48x98',
      length: legLen,
      quantity: 4,
      placements: legPlacements,
    });

    // --- Kansi ---
    const topY = H - BOARD_T / 2;
    const fullBoards = top.edgeWidth === BOARD_W ? top.count : top.count - 2;
    const boardZs: { z: number; w: number }[] = [];
    let zCursor = -W / 2;
    for (let i = 0; i < top.count; i++) {
      const edge = i === 0 || i === top.count - 1;
      const w = edge ? top.edgeWidth : BOARD_W;
      boardZs.push({ z: zCursor + w / 2, w });
      zCursor += w + top.gap;
    }
    const ripped = top.edgeWidth < BOARD_W;
    const fullZs = ripped ? boardZs.slice(1, -1) : boardZs;
    parts.push({
      id: 'top-board',
      name: 'Kansilauta',
      profileId: '22x120',
      length: L,
      quantity: fullBoards,
      placements: fullZs.map(({ z }) => box(0, topY, z, L, BOARD_T, BOARD_W)),
    });
    if (ripped) {
      parts.push({
        id: 'top-edge',
        name: `Kansilauta, reuna (halkaistu ${mm(top.edgeWidth)} mm leveäksi)`,
        profileId: '22x120',
        length: L,
        quantity: 2,
        placements: [boardZs[0], boardZs[boardZs.length - 1]].map(({ z, w }) =>
          box(0, topY, z, L, BOARD_T, w),
        ),
      });
    }

    // --- Alahylly: juoksut leveyssuunnassa jalkojen sisäpintaan, rimat pituussuunnassa päälle ---
    const railLen = Wf - 2 * FRAME_T; // jalkojen ulkoreunasta toiseen
    const railX = legX - FRAME_T; // jalkojen sisäpinnassa
    const railY = SHELF_RAIL_BOTTOM + FRAME_H / 2;
    const shelfBoardLen = 2 * (railX + FRAME_T / 2); // juoksujen ulkoreunasta toiseen
    const shelfY = SHELF_RAIL_BOTTOM + FRAME_H + BOARD_T / 2;
    let shelfBoards = 0;
    let shelfGap = 0;
    if (hasShelf) {
      parts.push({
        id: 'shelf-rail',
        name: 'Hyllyjuoksu',
        profileId: '48x98',
        length: railLen,
        quantity: 2,
        placements: [-1, 1].map((s) => box(s * railX, railY, 0, FRAME_T, FRAME_H, railLen)),
      });
      shelfBoards = Math.max(2, Math.floor((railLen + SHELF_MIN_GAP) / (BOARD_W + SHELF_MIN_GAP)));
      shelfGap = (railLen - shelfBoards * BOARD_W) / (shelfBoards - 1);
      parts.push({
        id: 'shelf-board',
        name: 'Hyllyrima',
        profileId: '22x120',
        length: shelfBoardLen,
        quantity: shelfBoards,
        placements: Array.from({ length: shelfBoards }, (_, i) =>
          box(0, shelfY, -railLen / 2 + BOARD_W / 2 + i * (BOARD_W + shelfGap), shelfBoardLen, BOARD_T, BOARD_W),
        ),
      });
    }

    // --- Kiinnikkeet ---
    const screws120 = 4 * 2 + crossbars * 4 + 4 * 2;
    const screws80 = 4 * 2 + (hasShelf ? 4 * 2 : 0);
    const topScrews = top.count * 2 * (2 + crossbars);
    const shelfScrews = shelfBoards * 4;
    const fasteners: FastenerUse[] = [
      {
        fastenerId: 'screw-6x120',
        quantity: screws120,
        note:
          'Runko: 2 / nurkka pitkän sivupuun läpi päätypuuhun' +
          (crossbars > 0 ? ', 2 / välijuoksun pää' : '') +
          '; jalat: 2 / jalka pitkän sivupuun läpi',
      },
      {
        fastenerId: 'screw-5x80',
        quantity: screws80,
        note: 'Jalat: 2 / jalka päätypuun läpi' + (hasShelf ? '; hyllyjuoksut: 2 / jalka' : ''),
      },
      {
        fastenerId: 'screw-4.5x50',
        quantity: topScrews + shelfScrews,
        note:
          `Kansi: 2 ruuvia / lauta jokaiseen tukeen (${topScrews} kpl)` +
          (hasShelf ? `; hyllyrimat: 2 / pää (${shelfScrews} kpl)` : ''),
      },
      { fastenerId: 'glue-wood', quantity: 1, note: 'Rungon nurkat ja jalkojen liitokset' },
    ];

    const toolIds = ['tape', 'square', 'pencil', 'circular-saw', 'miter-saw', 'drill', 'bits', 'clamps', 'sander'];

    // --- Vaiheet ---
    const diagonal = Math.sqrt(Lf * Lf + Wf * Wf);
    const steps: BuildStep[] = [];
    const cutList = [
      `4 jalkaa ${mm(legLen)} mm`,
      `2 pitkää sivupuuta ${mm(longApronLen)} mm`,
      `${2 + crossbars} kpl ${mm(shortApronLen)} mm (päätypuut${crossbars > 0 ? ' ja välijuoksut' : ''})`,
      ...(hasShelf ? [`2 hyllyjuoksua ${mm(railLen)} mm`] : []),
    ].join(', ');
    steps.push({
      id: 'cut',
      title: 'Sahaa osat mittaan',
      text:
        `Sahaa 48×98-puusta: ${cutList}. ` +
        `Sahaa 22×120-laudasta ${top.count} kansilautaa ${mm(L)} mm` +
        (hasShelf ? ` ja ${shelfBoards} hyllyrimaa ${mm(shelfBoardLen)} mm` : '') +
        '. Merkitse katkaisukohdat kulmaviivaimella, jotta päät ovat suorassa – suorat päät tekevät rungosta suorakulmaisen.',
      highlightPartIds: parts.map((p) => p.id),
      toolIds: ['tape', 'square', 'pencil', 'miter-saw', 'circular-saw'],
    });
    steps.push({
      id: 'frame',
      title: 'Kokoa runko',
      text:
        `Aseta päätypuut (${mm(shortApronLen)} mm) pitkien sivupuiden (${mm(longApronLen)} mm) väliin niin, että ` +
        `päätypuun ulkopinta on tasan sivupuun pään kanssa. Runko on ulkomitoiltaan ${mm(Lf)} × ${mm(Wf)} mm. ` +
        `Liimaa ja ruuvaa jokainen nurkka kahdella 6×120-ruuvilla sivupuun läpi. ` +
        (crossbars > 0
          ? `Lisää ${crossbars} välijuoksu${crossbars > 1 ? 'a' : ''} ${mm(supportSpacing)} mm välein (keskeltä keskelle päätypuusta), jotta kansilaudoilla on tuki enintään ${MAX_SUPPORT_SPAN} mm välein. `
          : '') +
        `Tarkista suorakulmaisuus: lävistäjien pitää olla yhtä pitkät, n. ${mm(diagonal)} mm.`,
      highlightPartIds: ['apron-long', 'apron-short', ...(crossbars > 0 ? ['crossbar'] : [])],
      toolIds: ['tape', 'square', 'drill', 'bits', 'clamps'],
    });
    steps.push({
      id: 'legs',
      title: 'Kiinnitä jalat',
      text:
        `Käännä runko ylösalaisin tasaiselle lattialle. Aseta jalat (${mm(legLen)} mm) rungon sisänurkkiin ` +
        `niin, että jalan 98 mm leveä kylki on päätypuuta vasten, kapea 48 mm syrjä pitkää sivupuuta vasten ` +
        `ja jalan pää on tasan rungon yläreunan kanssa. ` +
        `Purista paikalleen, liimaa ja ruuvaa jokaiseen jalkaan: 2 × 6×120 pitkän sivupuun läpi jalan kapeaan syrjään ` +
        `(ruuvi menee jalan 98 mm leveyden suuntaan) ja 2 × 5×80 päätypuun läpi jalan leveään kylkeen ` +
        `(lyhyempi ruuvi, koska jalkaa on tässä suunnassa vain 48 mm – 6×120 tulisi läpi). ` +
        `Tarkista kulmaviivaimella, että jalat ovat pystysuorassa.`,
      highlightPartIds: ['leg'],
      toolIds: ['square', 'drill', 'bits', 'clamps'],
    });
    if (hasShelf) {
      steps.push({
        id: 'shelf',
        title: 'Rakenna alahylly',
        text:
          `Merkitse jalkojen sisäpintaan korko ${SHELF_RAIL_BOTTOM} mm lattiasta. Ruuvaa hyllyjuoksut ` +
          `(${mm(railLen)} mm) pöydän päätyjen jalkaparien sisäpintaan niin, että juoksun alareuna on merkin kohdalla: liima ja 2 × 5×80 jokaiseen jalkaan. ` +
          `Aseta ${shelfBoards} hyllyrimaa (${mm(shelfBoardLen)} mm) pituussuunnassa juoksujen päälle tasavälein, väli n. ${mm(shelfGap)} mm, ` +
          `ja ruuvaa kumpikin pää kahdella 4,5×50-ruuvilla.`,
        highlightPartIds: ['shelf-rail', 'shelf-board'],
        toolIds: ['tape', 'pencil', 'drill', 'bits', 'clamps'],
      });
    }
    steps.push({
      id: 'top',
      title: 'Asenna kansi',
      text:
        `Käännä pöytä jaloilleen. ` +
        (top.overhangLimited
          ? `Huom: kannen ylitys on rajattu ${mm(o)} mm:iin (pyydetty ${mm(requestedOverhang)} mm), jotta reunalauta saa vähintään ${MIN_EDGE_SUPPORT} mm tuen rungosta. `
          : '') +
        (ripped
          ? `Halkaise kaksi kansilautaa pyörösahalla ${mm(top.edgeWidth)} mm leveiksi reunalaudoiksi (sahattu syrjä rungon puolelle). `
          : '') +
        `Asettele ${top.count} kansilautaa rungon päälle pöydän pituussuunnassa niin, että kansi ylittää rungon ${mm(o)} mm joka sivulta ` +
        `ja lautojen väli on ${mm(top.gap)} mm (käytä välikepalaa). Kannen koko on ${mm(L)} × ${mm(W)} mm. ` +
        `Esiporaa ja ruuvaa jokainen lauta kahdella 4,5×50-ruuvilla jokaiseen tukeen (päätypuut${crossbars > 0 ? ' ja välijuoksut' : ''}), yhteensä ${topScrews} ruuvia.`,
      highlightPartIds: ['top-board', ...(ripped ? ['top-edge'] : [])],
      toolIds: ['circular-saw', 'tape', 'drill', 'bits'],
    });
    steps.push({
      id: 'finish',
      title: 'Viimeistele',
      text:
        `Hio kannen pinta ja pyöristä terävät reunat ja nurkat (karkeus 80 → 120). ` +
        `Tarkista, että pöydän korkeus on ${mm(H)} mm ja ettei se keiku – tarvittaessa lyhennä pisintä jalkaa. ` +
        `Suojaa puu öljyllä tai lakalla, ulkokäytössä ulkopuun suoja-aineella.`,
      highlightPartIds: ['top-board', ...(ripped ? ['top-edge'] : []), 'leg'],
      toolIds: ['sander', 'tape'],
    });

    return {
      parts,
      fasteners,
      toolIds,
      steps,
      overall: { width: L, height: H, depth: W },
    };
  },
};
