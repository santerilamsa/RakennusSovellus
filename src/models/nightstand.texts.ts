import type { Lang } from '../i18n/lang';

// Yöpöydän tekstit kielittäin. Laskenta on nightstand.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface NightstandTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  D: number;
  H: number;
  legLen: number;
  /** Pitkän vyön ja pitkän hyllyriman pituus. */
  longLen: number;
  /** Lyhyen vyön ja lyhyen hyllyriman pituus. */
  shortLen: number;
  shelfLen: number;
  /** Hyllytason yläpinta lattiasta. */
  shelfTop: number;
  /** Hyllyrimojen alareuna lattiasta. */
  railBottom: number;
  /** Vapaa korkeus hyllyn ja vöiden välissä. */
  clearAbove: number;
  topBoards: number;
  topProfile: string;
  shelfBoards: number;
  shelfProfile: string;
  apronScrews: number;
  railScrews: number;
  topScrews: number;
  shelfScrews: number;
}

type Text = (c: NightstandTextCtx) => string;

export interface NightstandTexts {
  name: string;
  description: string;
  params: { width: string; depth: string; height: string; heightHelp: string };
  parts: { leg: string; longApron: string; shortApron: string; lowLongRail: string; lowShortRail: string; shelf: string; top: string };
  notes: { frame: Text; top: Text; shelf: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    ends: { title: string; text: Text };
    frame: { title: string; text: Text };
    shelf: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: NightstandTexts = {
  name: 'Yöpöytä',
  description: 'Yksinkertainen yöpöytä: nelijalkarunko, tilava kansitaso ja alahylly kirjoille tai laatikoille. Leveys, syvyys ja korkeus säädettävissä.',
  params: {
    width: 'Leveys',
    depth: 'Syvyys',
    height: 'Korkeus',
    heightHelp: 'Sovita yöpöydän kansi sängyn patjan yläpinnan korkeudelle tai hieman sen alle (tavallisesti 500–600 mm).',
  },
  parts: {
    leg: 'Jalka',
    longApron: 'Pitkä vyö',
    shortApron: 'Lyhyt vyö',
    lowLongRail: 'Pitkä hyllyrima',
    lowShortRail: 'Lyhyt hyllyrima',
    shelf: 'Hyllylauta',
    top: 'Kansilauta',
  },
  notes: {
    frame: (c) => `Vyöt ja hyllyrimat jalkoihin jalan läpi: vöihin 2 / liitos (${c.apronScrews} kpl), rimoihin 1 / liitos (${c.railScrews} kpl)`,
    top: (c) => `Kansilaudat vöihin: 4 / lauta, ${c.topBoards} lautaa (${c.topScrews} kpl)`,
    shelf: (c) => `Hyllylaudat rimoihin: 4 / lauta, ${c.shelfBoards} lautaa (${c.shelfScrews} kpl)`,
    glue: 'Liimaa vyö- ja rimaliitokset ruuvauksen lisäksi',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta neljä jalkaa ${c.mm(c.legLen)} mm. Sahaa 22×70-laudasta kaksi pitkää vyötä ${c.mm(c.longLen)} mm ja kaksi lyhyttä vyötä ${c.mm(c.shortLen)} mm. ` +
        `Sahaa 22×45-laudasta kaksi pitkää hyllyrimaa ${c.mm(c.longLen)} mm ja kaksi lyhyttä hyllyrimaa ${c.mm(c.shortLen)} mm. ` +
        `Sahaa ${c.shelfProfile}-laudasta ${c.shelfBoards} hyllylautaa ${c.mm(c.shelfLen)} mm ja ${c.topProfile}-laudasta ${c.topBoards} kansilautaa ${c.mm(c.W)} mm; halkaise tarvittaessa uloin lauta niin, että laudat täyttävät leveydet. ` +
        'Hio kulmat ja särmät heti sahauksen jälkeen.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Merkitse jalkoihin hyllyrimojen paikka: rimojen alareuna ${c.mm(c.railBottom)} mm lattiasta. Liimaa ja ruuvaa lyhyt vyö (${c.mm(c.shortLen)} mm) kahden jalan väliin jalkojen yläpäiden tasalle ja lyhyt hyllyrima samoin alemmas, molemmat jalkojen ulkopinnan keskelle. ` +
        'Esiporaa ja käytä vöihin 2 × 5×80 ja rimaan 1 × 5×80 jokaiseen liitokseen. Tee kaksi samanlaista päätyä.',
    },
    frame: {
      title: 'Liitä päädyt pitkillä osilla',
      text: (c) =>
        `Nosta päädyt pystyyn ja kiinnitä pitkät vyöt (${c.mm(c.longLen)} mm) ja pitkät hyllyrimat (${c.mm(c.longLen)} mm) liimalla ja ruuveilla jalkojen väliin samoille korkeuksille. ` +
        'Mittaa lävistäjät: kun ne ovat yhtä pitkät, runko on suorakulmainen. Käännä runko jaloilleen ja tarkista, ettei se heiluta.',
    },
    shelf: {
      title: 'Asenna alahylly',
      text: (c) =>
        `Aseta ${c.shelfBoards} hyllylautaa (${c.mm(c.shelfLen)} mm) lyhyiden rimojen päälle tiiviisti vierekkäin ja ruuvaa ne rimoihin (4 × 4×40 / lauta, yhteensä ${c.shelfScrews} kpl). ` +
        `Hyllyn yläpinta on ${c.mm(c.shelfTop)} mm lattiasta ja sen yläpuolelle jää ${c.mm(c.clearAbove)} mm vapaata tilaa.`,
    },
    top: {
      title: 'Kiinnitä kansi',
      text: (c) =>
        `Aseta kansilaudat vöiden päälle tiiviisti vierekkäin niin, että ne ylittävät jalat 15 mm joka sivulla, ja ruuvaa ne vöihin (4 × 4,5×50 / lauta, yhteensä ${c.topScrews} kpl). ` +
        `Kansi on ${c.mm(c.W)} × ${c.mm(c.D)} mm ja yöpöydän korkeus ${c.mm(c.H)} mm. Upota ruuvinkannat pinnan alle.`,
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat ja pyöristä kulmat ja särmät. Käsittele pinta öljyllä, vahalla tai vesiohenteisella lakalla; anna kuivua tuulettuvassa tilassa ennen kuin tuot yöpöydän makuuhuoneeseen.',
    },
  },
};

const en: NightstandTexts = {
  name: 'Nightstand',
  description: 'A simple nightstand: four-legged frame, a roomy top and a lower shelf for books or boxes. Width, depth and height adjustable.',
  params: {
    width: 'Width',
    depth: 'Depth',
    height: 'Height',
    heightHelp: 'Match the top to the height of your mattress or a little below it (usually 500–600 mm).',
  },
  parts: {
    leg: 'Leg',
    longApron: 'Long apron',
    shortApron: 'Short apron',
    lowLongRail: 'Long shelf rail',
    lowShortRail: 'Short shelf rail',
    shelf: 'Shelf board',
    top: 'Top board',
  },
  notes: {
    frame: (c) => `Aprons and shelf rails to the legs through the leg: 2 per apron joint (${c.apronScrews} pcs), 1 per rail joint (${c.railScrews} pcs)`,
    top: (c) => `Top boards to the aprons: 4 per board, ${c.topBoards} boards (${c.topScrews} pcs)`,
    shelf: (c) => `Shelf boards to the rails: 4 per board, ${c.shelfBoards} boards (${c.shelfScrews} pcs)`,
    glue: 'Glue the apron and rail joints as well as screwing them',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut four legs at ${c.mm(c.legLen)} mm. From 22×70, cut two long aprons at ${c.mm(c.longLen)} mm and two short aprons at ${c.mm(c.shortLen)} mm. ` +
        `From 22×45, cut two long shelf rails at ${c.mm(c.longLen)} mm and two short shelf rails at ${c.mm(c.shortLen)} mm. ` +
        `From ${c.shelfProfile} boards, cut ${c.shelfBoards} shelf boards at ${c.mm(c.shelfLen)} mm, and from ${c.topProfile} boards ${c.topBoards} top boards at ${c.mm(c.W)} mm; rip the outermost board if needed so the boards fill the widths. ` +
        'Ease the corners and edges right after cutting.',
    },
    ends: {
      title: 'Assemble the ends',
      text: (c) =>
        `Mark the shelf rail position on the legs: bottom edge of the rails ${c.mm(c.railBottom)} mm above the floor. Glue and screw a short apron (${c.mm(c.shortLen)} mm) between two legs, flush with the tops of the legs, and a short shelf rail lower down in the same way, both in the middle of the outer faces of the legs. ` +
        'Pre-drill and use 2 × 5×80 in each apron joint and 1 × 5×80 in each rail joint. Make two matching ends.',
    },
    frame: {
      title: 'Join the ends with the long parts',
      text: (c) =>
        `Stand the ends up and fix the long aprons (${c.mm(c.longLen)} mm) and the long shelf rails (${c.mm(c.longLen)} mm) between the legs at the same heights, with glue and screws. ` +
        'Measure the diagonals: when they match, the frame is square. Stand the frame on its legs and check that it does not rock.',
    },
    shelf: {
      title: 'Fit the lower shelf',
      text: (c) =>
        `Lay ${c.shelfBoards} shelf boards (${c.mm(c.shelfLen)} mm) on the short rails tight against each other and screw them to the rails (4 × 4×40 per board, ${c.shelfScrews} in total). ` +
        `The top of the shelf is ${c.mm(c.shelfTop)} mm above the floor, leaving ${c.mm(c.clearAbove)} mm of free space above it.`,
    },
    top: {
      title: 'Fit the top',
      text: (c) =>
        `Lay the top boards on the aprons tight against each other so that they overhang the legs by 15 mm on every side, and screw them to the aprons (4 × 4.5×50 per board, ${c.topScrews} in total). ` +
        `The top is ${c.mm(c.W)} × ${c.mm(c.D)} mm and the nightstand is ${c.mm(c.H)} mm high. Countersink the screw heads.`,
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces and round the corners and edges. Finish with oil, wax or a water-based varnish; let it dry in a ventilated room before bringing the nightstand into the bedroom.',
    },
  },
};

export const NIGHTSTAND_TEXTS: Record<Lang, NightstandTexts> = { fi, en };
