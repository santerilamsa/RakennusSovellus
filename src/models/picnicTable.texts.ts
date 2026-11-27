import type { Lang } from '../i18n/lang';

// Piknikpöydän tekstit kielittäin. Laskenta on picnicTable.ts:ssä; tänne tulevat vain valmiiksi
// lasketut luvut (PicnicTableTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface PicnicTableTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 800", en "1,800". */
  mm: (v: number) => string;
  L: number;
  W: number;
  H: number;
  Hb: number;
  /** Ulkosyvyys penkkeineen. */
  depth: number;
  nFrames: number;
  /** Kehikoiden liitostasojen väli. */
  frameSpacing: number;
  /** Lautojen vapaa jänneväli kehikoiden välissä. */
  clearSpan: number;
  /** Kannen pää kehikon ulkopinnasta. */
  overhang: number;
  tableLegLen: number;
  benchLegLen: number;
  cleatLen: number;
  beamLen: number;
  /** Penkkipuu ulottuu pöydän jalkojen ulkopinnasta näin paljon kummallekin puolelle. */
  beamBeyond: number;
  stretcherLen: number;
  topCount: number;
  topFull: number;
  topRipped: boolean;
  edgeWidth: number;
  topGap: number;
  seatBoards: number;
  seatGap: number;
  seatOffset: number;
  seatDepth: number;
  cleatInset: number;
  /** Vapaa korkeus istuimesta kannen alapintaan. */
  legRoom: number;
  frameDiagonal: number;
  frameScrews: number;
  stretcherScrews: number;
  screws80: number;
  topScrews: number;
  seatScrews: number;
  screws50: number;
}

type Text = (c: PicnicTableTextCtx) => string;

export interface PicnicTableTexts {
  name: string;
  description: string;
  params: {
    length: string;
    tableWidth: string;
    tableWidthHelp: string;
    tableHeight: string;
    benchHeight: string;
    benchHeightHelp: string;
  };
  parts: {
    topBoard: string;
    /** Halkaistu reunalauta; `rip` on leveys valmiiksi muotoiltuna. */
    topEdge: (rip: string) => string;
    seatBoard: string;
    tableLeg: string;
    topCleat: string;
    benchBeam: string;
    benchLeg: string;
    stretcher: string;
  };
  notes: { screw80: Text; screw50: Text };
  steps: {
    cut: { title: string; text: Text };
    frames: { title: string; text: Text };
    benchLegs: { title: string; text: Text };
    stretcher: { title: string; text: Text };
    top: { title: string; text: Text };
    seats: { title: string; text: Text };
    finish: { title: string; text: Text };
    place: { title: string; text: Text };
  };
}

const fi: PicnicTableTexts = {
  name: 'Piknikpöytä',
  description:
    'Ulkopöytä, jonka molemmille pitkille sivuille on kiinteä penkki samassa rungossa. Suorat jalat, tukeva kehikkorakenne ja keskijuoksu.',
  params: {
    length: 'Pituus',
    tableWidth: 'Pöydän leveys',
    tableWidthHelp: 'Pöytätason leveys. Penkit tulevat sen molemmille puolille, joten kokonaissyvyys on n. 830 mm enemmän.',
    tableHeight: 'Pöydän korkeus',
    benchHeight: 'Penkin korkeus',
    benchHeightHelp: 'Istuinlautojen yläpinta lattiasta.',
  },
  parts: {
    topBoard: 'Kansilauta',
    topEdge: (r) => `Kansilauta, reuna (halkaistu ${r} mm leveäksi)`,
    seatBoard: 'Istuinlauta',
    tableLeg: 'Pöydän jalka',
    topCleat: 'Kannen poikkipuu',
    benchBeam: 'Penkkipuu',
    benchLeg: 'Penkin jalka',
    stretcher: 'Keskijuoksu',
  },
  notes: {
    screw80: (c) =>
      `Kehikot: 4 / risteys (${c.frameScrews} kpl); keskijuoksu penkkipuihin 2 / kehikko (${c.stretcherScrews} kpl). Sinkitty tai ruostumaton ulkoruuvi`,
    screw50: (c) =>
      `Kansilaudat (${c.topScrews} kpl) ja istuinlaudat (${c.seatScrews} kpl): 2 / lauta / kehikko. Sinkitty tai ruostumaton ulkoruuvi`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Käytä ulkokäyttöön sopivaa puuta: painekyllästettyä kestopuuta (jalat maakosketukseen AB-luokkaa) tai kuusta/mäntyä, joka pintakäsitellään. ` +
        `Sahaa 28×95-laudasta ${c.topCount} kansilautaa ja ${c.seatBoards} istuinlautaa, kaikki ${c.mm(c.L)} mm` +
        (c.topRipped ? `; halkaise kahdesta kansilaudasta reunalaudat ${c.mm(c.edgeWidth)} mm leveiksi` : '') +
        `. Sahaa 48×98:sta ${2 * c.nFrames} pöydän jalkaa ${c.mm(c.tableLegLen)} mm, ${2 * c.nFrames} penkin jalkaa ${c.mm(c.benchLegLen)} mm, ` +
        `${c.nFrames} kannen poikkipuuta ${c.mm(c.cleatLen)} mm, ${c.nFrames} penkkipuuta ${c.mm(c.beamLen)} mm ja keskijuoksu ${c.mm(c.stretcherLen)} mm. ` +
        'Viistä poikkipuiden ja penkkipuiden alakulmat n. 30 mm, niin niihin ei kolhi. Kestopuuta sahatessa käytä hengityssuojainta ja käsineitä.',
    },
    frames: {
      title: 'Kokoa pöytäkehikot',
      text: (c) =>
        `Tee ${c.nFrames} samanlaista kehikkoa tasaisella alustalla. Aseta kaksi pöydän jalkaa (${c.mm(c.tableLegLen)} mm) lappeelleen ja kannen poikkipuu niiden päälle ` +
        `yläpäähän: poikkipuun yläsyrjä jalkojen yläpään tasalle ja jalkojen ulkosyrjät poikkipuun päiden tasalle (jalkojen ulkoreunojen väli ${c.mm(c.cleatLen)} mm). ` +
        `Aseta penkkipuu (${c.mm(c.beamLen)} mm) samalle puolelle jalkoja niin, että sen yläsyrjä on ${c.mm(c.benchLegLen)} mm jalkojen alapäästä ja se ulottuu ` +
        `${c.mm(c.beamBeyond)} mm kummankin jalan ulkosyrjän yli. Purista, tarkista kulmaviivaimella ja esiporaa 4 mm terällä. Ruuvaa jokainen risteys ` +
        '4 × 5×80 (sinkitty tai ruostumaton) neliöön, vähintään 25 mm reunoista.',
    },
    benchLegs: {
      title: 'Kiinnitä penkin jalat',
      text: (c) =>
        `Aseta penkin jalat (${c.mm(c.benchLegLen)} mm) penkkipuun päihin samalle puolelle kuin pöydän jalat: jalan yläpää penkkipuun yläsyrjän tasalle ` +
        'ja ulkosyrjä penkkipuun pään tasalle. Tarkista, että kaikkien jalkojen alapäät ovat samassa linjassa, ja ruuvaa 4 × 5×80 kuhunkin risteykseen. ' +
        `Mittaa kehikon lävistäjät (n. ${c.mm(c.frameDiagonal)} mm): kun ne ovat yhtä pitkät, kehikko on suorakulmainen.`,
    },
    stretcher: {
      title: 'Pystytä kehikot ja asenna keskijuoksu',
      text: (c) =>
        `Nosta kehikot pystyyn jalat ulospäin (vaakapuut kohti pöydän keskikohtaa) ja aseta ne ${c.mm(c.frameSpacing)} mm välein ` +
        `(lautojen vapaa jänneväli ${c.mm(c.clearSpan)} mm). Aseta keskijuoksu (${c.mm(c.stretcherLen)} mm) lappeelleen penkkipuiden päälle keskelle ` +
        'niin, että sen päät ovat uloimpien jalkojen ulkopinnan tasalla. Tarkista kehikot vesivaa’alla pystyyn ja ruuvaa keskijuoksu jokaiseen penkkipuuhun ' +
        '2 × 5×80. Keskijuoksu korvaa perinteisen vinotuen: se sitoo kehikot toisiinsa ja pitää ne pystyssä. Tue rakenne puristimilla, kunnes kansi on kiinni.',
    },
    top: {
      title: 'Kiinnitä kansilaudat',
      text: (c) =>
        `Ruuvaa kansilaudat (${c.mm(c.L)} mm) kannen poikkipuiden päälle pöydän pituussuunnassa niin, että päät ulottuvat ${c.mm(c.overhang)} mm ` +
        `kehikoiden ulkopinnan yli. Pöydän leveys on ${c.mm(c.W)} mm: poikkipuun päät jäävät ${c.mm(c.cleatInset)} mm kannen reunasta sisään. ` +
        (c.topRipped
          ? `Halkaistut reunalaudat (${c.mm(c.edgeWidth)} mm) tulevat uloimmiksi. `
          : '') +
        `Lautojen väli on ${c.mm(c.topGap)} mm, jotta sadevesi valuu pois: käytä välikkeinä esim. sopivia rimapaloja. Esiporaa 3 mm ja ruuvaa jokainen lauta ` +
        'jokaiseen poikkipuuhun 2 × 4,5×50 (sinkitty tai ruostumaton), 20 mm laudan reunoista. Laudan sydänpuoli ylöspäin vähentää kupruilua.',
    },
    seats: {
      title: 'Kiinnitä istuinlaudat',
      text: (c) =>
        `Ruuvaa kummallekin puolelle ${c.seatBoards / 2} istuinlautaa (${c.mm(c.L)} mm) penkkipuiden päälle ${c.mm(c.seatGap)} mm välein. ` +
        `Istuimen etureuna on ${c.mm(c.seatOffset)} mm pöydän reunasta ulospäin, ja istuimen syvyys on ${c.mm(c.seatDepth)} mm. ` +
        `Laudat ulottuvat kehikoiden yli yhtä paljon kuin kansi. Esiporaa ja ruuvaa 2 × 4,5×50 / lauta / penkkipuu. Istuimesta kannen alapintaan jää ${c.mm(c.legRoom)} mm jalkatilaa.`,
    },
    finish: {
      title: 'Hio ja pintakäsittele',
      text: () =>
        'Pyöristä kannen ja istuinten reunat ja kulmat hiomakoneella (karkeus 80 → 120), jotta niistä ei tartu tikkuja. ' +
        'Kuusi ja mänty käsitellään ulkopuuöljyllä tai kuultavalla puunsuojalla heti, myös lautojen päät ja alapinnat. ' +
        'Kestopuun voi jättää harmaantumaan tai öljytä, kun se on kuivunut. Uusi käsittely 1–2 vuoden välein.',
    },
    place: {
      title: 'Sijoita ja tarkista',
      text: (c) =>
        `Valmis pöytä on n. ${c.mm(c.L)} × ${c.mm(c.depth)} mm ja painava: nosta se kahdestaan. Sijoita se tasaiselle, kantavalle alustalle ` +
        'ja tarkista vesivaa’alla. Laattojen tai kivien päällä jalkojen päät pysyvät kuivina. Kiristä ruuvit kauden alussa, sillä puu elää ' +
        'kosteuden mukaan, ja tarkista, ettei ruosteisia tai irronneita ruuveja ole.',
    },
  },
};

const en: PicnicTableTexts = {
  name: 'Picnic table',
  description:
    'An outdoor table with a fixed bench on both long sides, built on the same frame. Straight legs, a sturdy frame and a center stretcher.',
  params: {
    length: 'Length',
    tableWidth: 'Table width',
    tableWidthHelp: 'Width of the table top. The benches go on both sides, so the overall depth is about 830 mm more.',
    tableHeight: 'Table height',
    benchHeight: 'Bench height',
    benchHeightHelp: 'Top of the seat boards from the floor.',
  },
  parts: {
    topBoard: 'Top board',
    topEdge: (r) => `Top board, edge (ripped to ${r} mm wide)`,
    seatBoard: 'Seat board',
    tableLeg: 'Table leg',
    topCleat: 'Top cleat',
    benchBeam: 'Bench beam',
    benchLeg: 'Bench leg',
    stretcher: 'Center stretcher',
  },
  notes: {
    screw80: (c) =>
      `Frames: 4 per crossing (${c.frameScrews} pcs); center stretcher to bench beams, 2 per frame (${c.stretcherScrews} pcs). Galvanized or stainless outdoor screws`,
    screw50: (c) =>
      `Top boards (${c.topScrews} pcs) and seat boards (${c.seatScrews} pcs): 2 per board per frame. Galvanized or stainless outdoor screws`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `Use timber suited for outdoor use: pressure-treated wood (ground-contact class for the legs) or spruce/pine that you finish. ` +
        `From 28×95, cut ${c.topCount} top boards and ${c.seatBoards} seat boards, all at ${c.mm(c.L)} mm` +
        (c.topRipped ? `; rip two of the top boards to ${c.mm(c.edgeWidth)} mm wide for the edges` : '') +
        `. From 48×98, cut ${2 * c.nFrames} table legs at ${c.mm(c.tableLegLen)} mm, ${2 * c.nFrames} bench legs at ${c.mm(c.benchLegLen)} mm, ` +
        `${c.nFrames} top cleats at ${c.mm(c.cleatLen)} mm, ${c.nFrames} bench beams at ${c.mm(c.beamLen)} mm and the center stretcher at ${c.mm(c.stretcherLen)} mm. ` +
        'Chamfer the lower corners of the cleats and bench beams about 30 mm so nobody bumps into them. Wear a dust mask and gloves when cutting treated wood.',
    },
    frames: {
      title: 'Assemble the table frames',
      text: (c) =>
        `Build ${c.nFrames} identical frames on a flat surface. Lay two table legs (${c.mm(c.tableLegLen)} mm) flat and place a top cleat across them at the upper end: ` +
        `the top edge of the cleat flush with the upper ends of the legs and the outer edges of the legs flush with the ends of the cleat (${c.mm(c.cleatLen)} mm over the legs). ` +
        `Place the bench beam (${c.mm(c.beamLen)} mm) on the same side of the legs so that its top edge is ${c.mm(c.benchLegLen)} mm from the lower ends of the legs and it extends ` +
        `${c.mm(c.beamBeyond)} mm past the outer edge of each leg. Clamp, check with a try square and pre-drill with a 4 mm bit. Fasten each crossing with ` +
        '4 × 5×80 (galvanized or stainless) in a square pattern, at least 25 mm from the edges.',
    },
    benchLegs: {
      title: 'Attach the bench legs',
      text: (c) =>
        `Place the bench legs (${c.mm(c.benchLegLen)} mm) at the ends of the bench beam on the same side as the table legs: the upper end of the leg flush with the top edge of the bench beam ` +
        'and its outer edge flush with the end of the beam. Check that the lower ends of all legs are in line, and fasten each crossing with 4 × 5×80. ' +
        `Measure the diagonals of the frame (about ${c.mm(c.frameDiagonal)} mm): when they are equal, the frame is square.`,
    },
    stretcher: {
      title: 'Stand the frames and fit the stretcher',
      text: (c) =>
        `Stand the frames up with the legs facing outward (cross pieces toward the middle of the table) and space them ${c.mm(c.frameSpacing)} mm apart ` +
        `(${c.mm(c.clearSpan)} mm clear span for the boards). Lay the center stretcher (${c.mm(c.stretcherLen)} mm) flat on top of the bench beams in the middle ` +
        'with its ends flush with the outer faces of the outermost legs. Check that the frames are plumb with a spirit level and screw the stretcher to each bench beam ' +
        'with 2 × 5×80. The stretcher replaces the traditional diagonal brace: it ties the frames together and keeps them upright. Hold the structure with clamps until the top is on.',
    },
    top: {
      title: 'Fasten the top boards',
      text: (c) =>
        `Screw the top boards (${c.mm(c.L)} mm) onto the top cleats along the length of the table so that the ends extend ${c.mm(c.overhang)} mm ` +
        `past the outer faces of the frames. The table is ${c.mm(c.W)} mm wide: the ends of the cleats stay ${c.mm(c.cleatInset)} mm in from the edge of the top. ` +
        (c.topRipped ? `The ripped edge boards (${c.mm(c.edgeWidth)} mm) go on the outside. ` : '') +
        `Leave a ${c.mm(c.topGap)} mm gap between boards so rain drains away: use offcuts of a suitable thickness as spacers. Pre-drill 3 mm and fasten each board ` +
        'to each cleat with 2 × 4.5×50 (galvanized or stainless), 20 mm from the board edges. Laying the boards heart side up reduces cupping.',
    },
    seats: {
      title: 'Fasten the seat boards',
      text: (c) =>
        `On each side, screw ${c.seatBoards / 2} seat boards (${c.mm(c.L)} mm) onto the bench beams with ${c.mm(c.seatGap)} mm gaps. ` +
        `The front edge of the seat is ${c.mm(c.seatOffset)} mm outward from the edge of the table, and the seat is ${c.mm(c.seatDepth)} mm deep. ` +
        `The boards overhang the frames as much as the top does. Pre-drill and fasten with 2 × 4.5×50 per board per bench beam. There is ${c.mm(c.legRoom)} mm of leg room from the seat to the underside of the top.`,
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Round over the edges and corners of the top and seats with a sander (80 → 120 grit) so they do not splinter. ' +
        'Treat spruce and pine with exterior wood oil or a semi-transparent wood stain right away, including the board ends and undersides. ' +
        'Pressure-treated wood can be left to weather grey or oiled once it has dried. Renew the finish every 1–2 years.',
    },
    place: {
      title: 'Place and check',
      text: (c) =>
        `The finished table is about ${c.mm(c.L)} × ${c.mm(c.depth)} mm and heavy: lift it with two people. Place it on a level, firm base ` +
        'and check it with a spirit level. Pavers or stones under the legs keep the leg ends dry. Tighten the screws at the start of each season, as wood moves ' +
        'with moisture, and check for rusty or loose screws.',
    },
  },
};

export const PICNIC_TABLE_TEXTS: Record<Lang, PicnicTableTexts> = { fi, en };
