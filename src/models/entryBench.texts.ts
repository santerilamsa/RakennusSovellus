import type { Lang } from '../i18n/lang';

// Eteispenkin tekstit kielittäin. Laskenta on entryBench.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface EntryBenchTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  D: number;
  H: number;
  legLen: number;
  /** Pitkän vyön ja pitkän hyllyriman pituus. */
  longLen: number;
  /** Lyhyen vyön ja lyhyen hyllyriman pituus. */
  shortLen: number;
  /** Poikkiriman pituus. */
  barLen: number;
  /** Hyllytuen pituus. */
  supportLen: number;
  slatLen: number;
  /** Poikkirimoja (myös hyllytukia / taso). */
  bars: number;
  /** Hyllytasoja (rajauksen jälkeen). */
  shelves: number;
  requestedShelves: number;
  shelvesLimited: boolean;
  maxShelves: number;
  /** Hyllytasojen yläpinnat lattiasta alhaalta ylös. */
  shelfTops: number[];
  /** Hyllyrimojen alareunat lattiasta alhaalta ylös. */
  railBottoms: number[];
  /** Vapaa korkeus hyllyn yläpuolella (kahdella tasolla pienempi arvo). */
  clearAbove: number;
  slats: number;
  slatGap: number;
  seatBoards: number;
  seatProfile: string;
  apronScrews: number;
  railScrews: number;
  barScrews: number;
  seatScrews: number;
  supportScrews: number;
  slatScrews: number;
}

type Text = (c: EntryBenchTextCtx) => string;

export interface EntryBenchTexts {
  name: string;
  description: string;
  params: { length: string; depth: string; height: string; heightHelp: string; shelves: string; shelvesHelp: string };
  parts: {
    leg: string;
    longApron: string;
    shortApron: string;
    crossBar: string;
    shelfLongRail: string;
    shelfShortRail: string;
    shelfSupport: string;
    slat: string;
    seat: string;
  };
  notes: { frame: Text; seat: Text; slats: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    ends: { title: string; text: Text };
    frame: { title: string; text: Text };
    shelf: { title: string; text: Text };
    seat: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: EntryBenchTexts = {
  name: 'Eteispenkki kenkätilalla',
  description: 'Penkki eteiseen: istuintaso ja sen alla latoista tehty kenkähylly, jossa on yksi tai kaksi tasoa. Pituus, syvyys, istuinkorkeus ja hyllytasojen määrä säädettävissä.',
  params: {
    length: 'Pituus',
    depth: 'Syvyys',
    height: 'Istuinkorkeus',
    heightHelp: 'Tavallinen istuinkorkeus on 420–460 mm. Kahdelle hyllytasolle tarvitaan vähintään noin 410 mm.',
    shelves: 'Hyllytasot',
    shelvesHelp: 'Kenkähyllyn tasojen määrä. Kahden tason välille jää vähintään 100 mm vapaata korkeutta; matalaan penkkiin mahtuu yksi taso.',
  },
  parts: {
    leg: 'Jalka',
    longApron: 'Pitkä vyö',
    shortApron: 'Lyhyt vyö',
    crossBar: 'Poikkirima',
    shelfLongRail: 'Pitkä hyllyrima',
    shelfShortRail: 'Lyhyt hyllyrima',
    shelfSupport: 'Hyllytuki',
    slat: 'Hyllylatta',
    seat: 'Istuinlauta',
  },
  notes: {
    frame: (c) => `Vyöt ja hyllyrimat jalkoihin jalan läpi: vöihin 2 / liitos (${c.apronScrews} kpl), rimoihin 1 / liitos (${c.railScrews} kpl)${c.bars > 0 ? `, poikkirimat vöiden läpi (${c.barScrews} kpl)` : ''}`,
    seat: (c) => `Istuinlaudat vöihin${c.bars > 0 ? ' ja poikkirimoihin' : ''}: ${c.seatBoards} lautaa (${c.seatScrews} kpl)${c.supportScrews > 0 ? `; hyllytukien päät etu- ja takarimaan (${c.supportScrews} kpl)` : ''}`,
    slats: (c) => `Hyllylatat rimoihin: ${c.slats} lattaa / taso, ${c.shelves} ${c.shelves === 1 ? 'taso' : 'tasoa'} (${c.slatScrews} kpl)`,
    glue: 'Liimaa vyö- ja rimaliitokset ruuvauksen lisäksi',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta neljä jalkaa ${c.mm(c.legLen)} mm. Sahaa 22×70-laudasta kaksi pitkää vyötä ${c.mm(c.longLen)} mm, kaksi lyhyttä vyötä ${c.mm(c.shortLen)} mm` +
        (c.bars > 0 ? ` ja ${c.bars} poikkirimaa ${c.mm(c.barLen)} mm. ` : '. ') +
        `Sahaa 22×45-laudasta ${2 * c.shelves} pitkää hyllyrimaa ${c.mm(c.longLen)} mm ja ${2 * c.shelves} lyhyttä hyllyrimaa ${c.mm(c.shortLen)} mm` +
        (c.bars > 0 ? ` sekä ${c.bars * c.shelves} hyllytukea ${c.mm(c.supportLen)} mm. ` : '. ') +
        `Sahaa 22×70-laudasta ${c.slats * c.shelves} hyllylattaa ${c.mm(c.slatLen)} mm ja ${c.seatProfile}-laudasta ${c.seatBoards} istuinlautaa ${c.mm(c.L)} mm; halkaise tarvittaessa uloin istuinlauta niin, että laudat täyttävät ${c.mm(c.D)} mm:n syvyyden. ` +
        'Hio kulmat ja särmät heti sahauksen jälkeen.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Merkitse jalkoihin hyllyrimojen paikat: ${c.shelves === 1 ? `rimojen alareuna ${c.mm(c.railBottoms[0])} mm` : `alemman tason rimojen alareuna ${c.mm(c.railBottoms[0])} mm ja ylemmän ${c.mm(c.railBottoms[1])} mm`} lattiasta. ` +
        `Liimaa ja ruuvaa lyhyt vyö (${c.mm(c.shortLen)} mm) kahden jalan väliin jalkojen yläpäiden tasalle ja lyhyet hyllyrimat (${c.mm(c.shortLen)} mm) merkittyihin kohtiin, kaikki jalkojen ulkopinnan keskelle. ` +
        'Esiporaa ja käytä vöihin 2 × 5×80 ja rimoihin 1 × 5×80 jokaiseen liitokseen. Tee kaksi samanlaista päätyä.',
    },
    frame: {
      title: 'Liitä päädyt pitkillä osilla',
      text: (c) =>
        `Nosta päädyt pystyyn ja kiinnitä pitkät vyöt ja pitkät hyllyrimat (${c.mm(c.longLen)} mm) liimalla ja ruuveilla jalkojen väliin samoille korkeuksille. ` +
        (c.bars > 0
          ? `Kiinnitä ${c.bars} poikkirimaa (${c.mm(c.barLen)} mm) pitkien vöiden väliin tasavälein vöiden yläreunan tasalle ja ${c.bars * c.shelves} hyllytukea (${c.mm(c.supportLen)} mm) samoihin kohtiin hyllyrimojen väliin. `
          : '') +
        'Mittaa lävistäjät: kun ne ovat yhtä pitkät, runko on suorakulmainen. Käännä runko jaloilleen ja tarkista, ettei se heiluta.',
    },
    shelf: {
      title: 'Asenna kenkähylly',
      text: (c) =>
        `Ruuvaa ${c.slats} hyllylattaa (${c.mm(c.slatLen)} mm) kullekin tasolle lyhyiden rimojen päälle tasavälein, rako noin ${c.mm(c.slatGap)} mm (4 × 4×40 / latta${c.bars > 0 ? ' ja yksi ruuvi jokaiseen hyllytukeen' : ''}, yhteensä ${c.slatScrews} kpl). ` +
        (c.shelves === 1
          ? `Hyllyn yläpinta on ${c.mm(c.shelfTops[0])} mm lattiasta ja sen yläpuolelle jää ${c.mm(c.clearAbove)} mm vapaata tilaa.`
          : `Alemman hyllyn yläpinta on ${c.mm(c.shelfTops[0])} mm ja ylemmän ${c.mm(c.shelfTops[1])} mm lattiasta; kummankin yläpuolelle jää vähintään ${c.mm(c.clearAbove)} mm vapaata tilaa.`) +
        (c.shelvesLimited ? ` Hyllytasoja mahtuu tähän korkeuteen vain ${c.shelves}, joten pyydetty ${c.requestedShelves} tasoa rajattiin.` : ''),
    },
    seat: {
      title: 'Kiinnitä istuin',
      text: (c) =>
        `Aseta istuinlaudat vöiden${c.bars > 0 ? ' ja poikkirimojen' : ''} päälle tiiviisti vierekkäin niin, että ne ylittävät jalat 20 mm joka sivulla, ja ruuvaa ne alla oleviin osiin (4,5×50, yhteensä ${c.seatScrews} kpl). ` +
        `Istuin on ${c.mm(c.L)} × ${c.mm(c.D)} mm ja istuinkorkeus ${c.mm(c.H)} mm. Upota ruuvinkannat pinnan alle.`,
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat ja pyöristä istuimen kulmat ja särmät. Käsittele pinta kulutusta kestävällä lakalla tai öljyllä; eteisessä pinta kastuu ja likaantuu, joten kaksi lakkakerrosta kannattaa. Anna kuivua tuulettuvassa tilassa ennen käyttöä.',
    },
  },
};

const en: EntryBenchTexts = {
  name: 'Entryway bench with shoe storage',
  description: 'A bench for the hallway: a seat with a slatted shoe shelf of one or two levels underneath. Length, depth, seat height and number of shelves adjustable.',
  params: {
    length: 'Length',
    depth: 'Depth',
    height: 'Seat height',
    heightHelp: 'A usual seat height is 420–460 mm. Two shelf levels need at least about 410 mm.',
    shelves: 'Shelf levels',
    shelvesHelp: 'Number of shoe shelf levels. Two levels leave at least 100 mm of free height each; a low bench fits only one.',
  },
  parts: {
    leg: 'Leg',
    longApron: 'Long apron',
    shortApron: 'Short apron',
    crossBar: 'Cross bar',
    shelfLongRail: 'Long shelf rail',
    shelfShortRail: 'Short shelf rail',
    shelfSupport: 'Shelf support',
    slat: 'Shelf slat',
    seat: 'Seat board',
  },
  notes: {
    frame: (c) => `Aprons and shelf rails to the legs through the leg: 2 per apron joint (${c.apronScrews} pcs), 1 per rail joint (${c.railScrews} pcs)${c.bars > 0 ? `, cross bars through the aprons (${c.barScrews} pcs)` : ''}`,
    seat: (c) => `Seat boards to the aprons${c.bars > 0 ? ' and cross bars' : ''}: ${c.seatBoards} boards (${c.seatScrews} pcs)${c.supportScrews > 0 ? `; shelf support ends to the front and back rails (${c.supportScrews} pcs)` : ''}`,
    slats: (c) => `Shelf slats to the rails: ${c.slats} slats per level, ${c.shelves} ${c.shelves === 1 ? 'level' : 'levels'} (${c.slatScrews} pcs)`,
    glue: 'Glue the apron and rail joints as well as screwing them',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut four legs at ${c.mm(c.legLen)} mm. From 22×70, cut two long aprons at ${c.mm(c.longLen)} mm, two short aprons at ${c.mm(c.shortLen)} mm` +
        (c.bars > 0 ? ` and ${c.bars} cross bar${c.bars === 1 ? '' : 's'} at ${c.mm(c.barLen)} mm. ` : '. ') +
        `From 22×45, cut ${2 * c.shelves} long shelf rails at ${c.mm(c.longLen)} mm and ${2 * c.shelves} short shelf rails at ${c.mm(c.shortLen)} mm` +
        (c.bars > 0 ? ` and ${c.bars * c.shelves} shelf support${c.bars * c.shelves === 1 ? '' : 's'} at ${c.mm(c.supportLen)} mm. ` : '. ') +
        `From 22×70, cut ${c.slats * c.shelves} shelf slats at ${c.mm(c.slatLen)} mm, and from ${c.seatProfile} boards ${c.seatBoards} seat boards at ${c.mm(c.L)} mm; rip the outermost seat board if needed so the boards fill the ${c.mm(c.D)} mm depth. ` +
        'Ease the corners and edges right after cutting.',
    },
    ends: {
      title: 'Assemble the ends',
      text: (c) =>
        `Mark the shelf rail positions on the legs: ${c.shelves === 1 ? `bottom edge of the rails ${c.mm(c.railBottoms[0])} mm` : `bottom edge of the lower rails ${c.mm(c.railBottoms[0])} mm and of the upper rails ${c.mm(c.railBottoms[1])} mm`} above the floor. ` +
        `Glue and screw a short apron (${c.mm(c.shortLen)} mm) between two legs, flush with the tops of the legs, and the short shelf rails (${c.mm(c.shortLen)} mm) at the marks, all in the middle of the outer faces of the legs. ` +
        'Pre-drill and use 2 × 5×80 in each apron joint and 1 × 5×80 in each rail joint. Make two matching ends.',
    },
    frame: {
      title: 'Join the ends with the long parts',
      text: (c) =>
        `Stand the ends up and fix the long aprons and long shelf rails (${c.mm(c.longLen)} mm) between the legs at the same heights, with glue and screws. ` +
        (c.bars > 0
          ? `Fit ${c.bars} cross bar${c.bars === 1 ? '' : 's'} (${c.mm(c.barLen)} mm) between the long aprons at even spacing, flush with the tops of the aprons, and ${c.bars * c.shelves} shelf support${c.bars * c.shelves === 1 ? '' : 's'} (${c.mm(c.supportLen)} mm) at the same positions between the shelf rails. `
          : '') +
        'Measure the diagonals: when they match, the frame is square. Stand the frame on its legs and check that it does not rock.',
    },
    shelf: {
      title: 'Fit the shoe shelf',
      text: (c) =>
        `Screw ${c.slats} shelf slats (${c.mm(c.slatLen)} mm) to each level on top of the short rails at even spacing, with a gap of about ${c.mm(c.slatGap)} mm (4 × 4×40 per slat${c.bars > 0 ? ' and one screw into each shelf support' : ''}, ${c.slatScrews} in total). ` +
        (c.shelves === 1
          ? `The top of the shelf is ${c.mm(c.shelfTops[0])} mm above the floor, leaving ${c.mm(c.clearAbove)} mm of free space above it.`
          : `The top of the lower shelf is ${c.mm(c.shelfTops[0])} mm and of the upper shelf ${c.mm(c.shelfTops[1])} mm above the floor; each leaves at least ${c.mm(c.clearAbove)} mm of free space above it.`) +
        (c.shelvesLimited ? ` Only ${c.shelves} shelf level fits this height, so the requested ${c.requestedShelves} was limited.` : ''),
    },
    seat: {
      title: 'Fit the seat',
      text: (c) =>
        `Lay the seat boards on the aprons${c.bars > 0 ? ' and cross bars' : ''} tight against each other so that they overhang the legs by 20 mm on every side, and screw them to the parts below (4.5×50, ${c.seatScrews} in total). ` +
        `The seat is ${c.mm(c.L)} × ${c.mm(c.D)} mm and the seat height is ${c.mm(c.H)} mm. Countersink the screw heads.`,
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces and round the corners and edges of the seat. Finish with a hard-wearing varnish or oil; a hallway bench gets wet and dirty, so two coats of varnish are worthwhile. Let it dry in a ventilated room before use.',
    },
  },
};

export const ENTRY_BENCH_TEXTS: Record<Lang, EntryBenchTexts> = { fi, en };
