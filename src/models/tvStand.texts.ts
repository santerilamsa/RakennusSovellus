import type { Lang } from '../i18n/lang';

// TV-tason tekstit kielittäin. Laskenta on tvStand.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface TvStandTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  D: number;
  H: number;
  /** Päätysivujen väli. */
  Li: number;
  /** Väliseinien määrä (rajauksen jälkeen). */
  dividers: number;
  requestedDividers: number;
  minDividers: number;
  maxDividers: number;
  /** Pyydetty määrä muutettiin aukkojen leveyden takia. */
  dividersAdjusted: boolean;
  /** Aukkoja. */
  bays: number;
  /** Aukon vapaa leveys. */
  clear: number;
  /** Paneelin korkeus pohjan ja kannen välissä. */
  panelH: number;
  /** Väliseinän syvyys. */
  dividerD: number;
  baseBoards: number;
  baseProfile: string;
  /** Laudat yhdessä paneelissa. */
  panelBoards: number;
  panelProfile: string;
  /** Paneelit yhteensä (päädyt + väliseinät). */
  panelCount: number;
  panelScrews: number;
  railEndScrews: number;
  railDividerScrews: number;
  railTopScrews: number;
}

type Text = (c: TvStandTextCtx) => string;

export interface TvStandTexts {
  name: string;
  description: string;
  params: { length: string; depth: string; height: string; dividers: string; dividersHelp: string };
  parts: { bottom: string; side: string; divider: string; backRail: string; top: string };
  notes: { panels: Text; rails: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    panels: { title: string; text: Text };
    carcass: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: TvStandTexts = {
  name: 'TV-taso',
  description: 'Matala, avohyllyinen TV-taso: kansi, pohja ja väliseinillä jaetut aukot laitteille ja säilytykselle. Pituus, syvyys, korkeus ja väliseinien määrä säädettävissä.',
  params: {
    length: 'Pituus',
    depth: 'Syvyys',
    height: 'Korkeus',
    dividers: 'Väliseinät',
    dividersHelp: 'Väliseinien määrä. Aukon vapaa leveys pidetään 250–600 mm:ssä: liian leveä aukko notkistaisi kantta, joten määrää säädetään tarvittaessa.',
  },
  parts: {
    bottom: 'Pohjalauta',
    side: 'Päätysivun lauta',
    divider: 'Väliseinän lauta',
    backRail: 'Takarima',
    top: 'Kansilauta',
  },
  notes: {
    panels: (c) => `Kansi ja pohja paneelien päihin (${c.panelCount} paneelia) sekä takarimat päätysivuihin: ${c.panelScrews + c.railEndScrews} kpl`,
    rails: (c) => `Takarimat väliseinien takasyrjiin (${c.railDividerScrews} kpl) ja kanteen sekä pohjaan (${c.railTopScrews} kpl)`,
    glue: 'Liimaa paneelilaudat reunoistaan yhteen ja paneelien päädyt liimalla kanteen ja pohjaan',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa ${c.baseProfile}-laudasta ${c.baseBoards} pohjalautaa ja ${c.baseBoards} kansilautaa ${c.mm(c.L)} mm; halkaise tarvittaessa uloin lauta niin, että laudat täyttävät ${c.mm(c.D)} mm:n syvyyden. ` +
        `Sahaa ${c.panelProfile}-laudasta päätysivuihin ${2 * c.panelBoards} lautaa ${c.mm(c.D)} mm ja väliseinille ${c.dividers * c.panelBoards} lautaa ${c.mm(c.dividerD)} mm (halkaise laudat niin, että paneelin korkeudeksi tulee ${c.mm(c.panelH)} mm). ` +
        `Sahaa 22×70-laudasta kaksi takarimaa ${c.mm(c.Li)} mm. Hio kulmat ja särmät heti sahauksen jälkeen.`,
    },
    panels: {
      title: 'Liimaa paneelit',
      text: (c) =>
        `Liimaa paneelien laudat reunoistaan yhteen ja puristimiin, kunnes liima on kovettunut: ${c.panelCount} paneelia (2 päätysivua ja ${c.dividers} väliseinä${c.dividers === 1 ? '' : 'ä'}), joissa on ${c.panelBoards} lautaa. ` +
        `Paneelien korkeus on ${c.mm(c.panelH)} mm. Päätysivut ovat ${c.mm(c.D)} mm ja väliseinät ${c.mm(c.dividerD)} mm syviä. Tasoita liimakohdat hiomalla.`,
    },
    carcass: {
      title: 'Kokoa runko',
      text: (c) =>
        `Aseta pohjalaudat tiiviisti vierekkäin lattialle ja merkitse paneelien paikat: päätysivut päihin ja ${c.dividers} väliseinä${c.dividers === 1 ? '' : 'ä'} niin, että aukkojen vapaa leveys on ${c.mm(c.clear)} mm. ` +
        'Liimaa ja ruuvaa paneelit pystyyn pohjan läpi (4,5×50, noin 150 mm:n välein). Kiinnitä takarimat päätysivujen väliin takareunaan: toinen pohjan päälle ja toinen ylös kannen alapinnan tasalle; väliseinät jäävät rimojen eteen. ' +
        (c.dividersAdjusted
          ? `Väliseinien määrä on rajattu: pyydetty ${c.requestedDividers} kpl muutettiin ${c.dividers} kappaleeseen, jotta aukot pysyvät 250–600 mm:n levyisinä. `
          : '') +
        'Tarkista kulmat kulmaviivaimella ennen liiman kovettumista.',
    },
    top: {
      title: 'Kiinnitä kansi',
      text: (c) =>
        `Aseta kansilaudat tiiviisti vierekkäin paneelien ja takarimojen päälle ja ruuvaa ne paneelien päihin ja ylimpään takarimaan. TV-tason mitat ovat ${c.mm(c.L)} × ${c.mm(c.D)} mm ja korkeus ${c.mm(c.H)} mm. ` +
        `Mittaa vesivaa'alla, että kansi on suorassa, ja upota ruuvinkannat pinnan alle. Tee tarvittaessa kaapelireikä takarimaan tai kannen taakse.`,
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat ja pyöristä kulmat ja särmät. Käsittele pinta öljyllä, vahalla tai vesiohenteisella lakalla ja anna kuivua tuulettuvassa tilassa. Jätä takareuna auki, jotta laitteiden lämpö pääsee poistumaan.',
    },
  },
};

const en: TvStandTexts = {
  name: 'TV stand',
  description: 'A low, open TV stand: top, bottom and dividers forming bays for equipment and storage. Length, depth, height and number of dividers adjustable.',
  params: {
    length: 'Length',
    depth: 'Depth',
    height: 'Height',
    dividers: 'Dividers',
    dividersHelp: 'Number of dividers. The clear width of each bay is kept between 250 and 600 mm: a bay that is too wide would let the top sag, so the number is adjusted if necessary.',
  },
  parts: {
    bottom: 'Bottom board',
    side: 'End panel board',
    divider: 'Divider board',
    backRail: 'Back rail',
    top: 'Top board',
  },
  notes: {
    panels: (c) => `Top and bottom to the panel ends: ${c.panelCount} panels, ${c.panelScrews + c.railEndScrews} pcs including the rail end screws`,
    rails: (c) => `Back rails to the divider back edges (${c.railDividerScrews} pcs) and to the top and bottom (${c.railTopScrews} pcs)`,
    glue: 'Glue the panel boards edge to edge, and glue the panel ends to the top and bottom as well',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From ${c.baseProfile} boards, cut ${c.baseBoards} bottom boards and ${c.baseBoards} top boards at ${c.mm(c.L)} mm; rip the outermost board if needed so the boards fill the ${c.mm(c.D)} mm depth. ` +
        `From ${c.panelProfile} boards, cut ${2 * c.panelBoards} boards at ${c.mm(c.D)} mm for the end panels and ${c.dividers * c.panelBoards} boards at ${c.mm(c.dividerD)} mm for the dividers (rip them so each panel is ${c.mm(c.panelH)} mm high). ` +
        `From 22×70, cut two back rails at ${c.mm(c.Li)} mm. Ease the corners and edges right after cutting.`,
    },
    panels: {
      title: 'Glue the panels',
      text: (c) =>
        `Glue the boards of each panel together edge to edge and clamp them until the glue has set: ${c.panelCount} panels (2 end panels and ${c.dividers} divider${c.dividers === 1 ? '' : 's'}) of ${c.panelBoards} boards each. ` +
        `The panels are ${c.mm(c.panelH)} mm high. The end panels are ${c.mm(c.D)} mm deep and the dividers ${c.mm(c.dividerD)} mm deep. Sand the glue joints flat.`,
    },
    carcass: {
      title: 'Assemble the carcass',
      text: (c) =>
        `Lay the bottom boards tight against each other on the floor and mark the panel positions: the end panels at the ends and ${c.dividers} divider${c.dividers === 1 ? '' : 's'} so that the clear width of each bay is ${c.mm(c.clear)} mm. ` +
        'Glue and screw the panels upright through the bottom (4.5×50, about 150 mm apart). Fit the back rails between the end panels, one on the bottom and one up against the underside of the top, at the back edge; the dividers stop in front of the rails. ' +
        (c.dividersAdjusted
          ? `The number of dividers has been limited: the requested ${c.requestedDividers} was changed to ${c.dividers} so that the bays stay between 250 and 600 mm wide. `
          : '') +
        'Check the corners with a square before the glue sets.',
    },
    top: {
      title: 'Fit the top',
      text: (c) =>
        `Lay the top boards tight against each other on the panels and back rails, and screw them to the panel ends and the upper back rail. The TV stand is ${c.mm(c.L)} × ${c.mm(c.D)} mm and ${c.mm(c.H)} mm high. ` +
        'Check with a spirit level that the top is flat and countersink the screw heads. If needed, cut a cable notch behind the top.',
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces and round the corners and edges. Finish with oil, wax or a water-based varnish and let it dry in a ventilated room. Leave the back open so heat from the equipment can escape.',
    },
  },
};

export const TV_STAND_TEXTS: Record<Lang, TvStandTexts> = { fi, en };
