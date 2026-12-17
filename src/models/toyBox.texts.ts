import type { Lang } from '../i18n/lang';

// Lelulaatikon tekstit kielittäin. Laskenta on toyBox.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface ToyBoxTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  D: number;
  /** Seinän korkeus. */
  Hw: number;
  /** Kokonaiskorkeus kansineen. */
  total: number;
  levels: number;
  /** Päätyseinälaudan pituus. */
  endLen: number;
  /** Sovitusriman pituus. */
  cleatLen: number;
  floorBoards: number;
  lidBoards: number;
  /** Pohjalaudan profiili, esim. "22×145". */
  floorProfile: string;
  frameScrews: number;
  /** 4×40-ruuvit: pohja ja kansi. */
  smallScrews: number;
}

type Text = (c: ToyBoxTextCtx) => string;

export interface ToyBoxTexts {
  name: string;
  description: string;
  params: { length: string; depth: string; height: string; heightHelp: string };
  parts: { floor: string; post: string; wallLong: string; wallEnd: string; lid: string; cleat: string };
  notes: { frame: Text; small: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    walls: { title: string; text: Text };
    lid: { title: string; text: Text };
    safety: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: ToyBoxTexts = {
  name: 'Lelulaatikko',
  description:
    'Matala lelulaatikko irtonaisella kannella: ei saranoita, joten kansi ei puristu sormille. Pituus, syvyys ja korkeus (lautakerroksina) säädettävissä.',
  params: {
    length: 'Pituus',
    depth: 'Syvyys',
    height: 'Korkeus',
    heightHelp: 'Seinän korkeus tulee 145 mm:n lautakerroksina: 290, 435 tai 580 mm. Pohja ja kansi tuovat kokonaiskorkeuteen 44 mm lisää.',
  },
  parts: { floor: 'Pohjalauta', post: 'Kulmapysty', wallLong: 'Pitkä seinälauta', wallEnd: 'Päätyseinälauta', lid: 'Kansilauta', cleat: 'Kannen sovitusrima' },
  notes: {
    frame: (c) => `Seinälaudat kulmapystyihin laudan läpi: 2 / liitos (${c.frameScrews} kpl)`,
    small: (c) => `Pohja- ja kansilaudat: 4 / lauta (${c.smallScrews} kpl)`,
    glue: 'Liimaa kannen sovitusrimat ja kulmapystyt ruuvauksen lisäksi',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 42×42-puusta neljä kulmapystyä ${c.mm(c.Hw)} mm. Sahaa 22×145-laudasta ${c.levels * 2} pitkää seinälautaa ${c.mm(c.L)} mm ja ${c.levels * 2} päätyseinälautaa ${c.mm(c.endLen)} mm. ` +
        `Sahaa ${c.floorProfile}-laudasta ${c.floorBoards} pohjalautaa ${c.mm(c.L)} mm ja ${c.lidBoards} kansilautaa ${c.mm(c.L)} mm niin, että ne täyttävät ${c.mm(c.D)} mm:n syvyyden (halkaise tarvittaessa uloin lauta). ` +
        `Sahaa 22×45-rimasta kaksi sovitusrimaa ${c.mm(c.cleatLen)} mm. Pyöristä kaikki kulmat ja särmät heti sahauksen jälkeen.`,
    },
    walls: {
      title: 'Kokoa laatikko',
      text: (c) =>
        `Ruuvaa pohjalaudat (${c.floorBoards} kpl, 4 × 4×40 / lauta) tiiviisti vierekkäin. Liimaa ja ruuvaa kulmapystyt pohjan päälle laatikon sisänurkkiin ja kiinnitä seinälaudat niiden ulkopuolelle: ${c.levels} lautaa päällekkäin ilman rakoa, päätylaudat pitkien seinien välissä. ` +
        'Esiporaa ja käytä 2 × 4,5×50 jokaiseen liitokseen. Mittaa lävistäjät: kun ne ovat yhtä pitkät, laatikko on suorakulmainen.',
    },
    lid: {
      title: 'Tee irtonainen kansi',
      text: (c) =>
        `Aseta kansilaudat tiiviisti vierekkäin laatikon päälle ja ruuvaa ne kahteen sovitusrimaan (${c.mm(c.cleatLen)} mm) kannen alle, rimat seinien sisäpuolella 3 mm:n välyksellä ${c.mm(c.L - 2 * 22 - 2 * 3 - 2 * 22)} mm:n välein. ` +
        `Kansi ei kiinnity laatikkoon mitenkään: se nostetaan suoraan ylös. Tee kanteen kaksi kahvauraa (sorvaa tai sahaa ja hio pyöreäksi), jotta lapsi saa otteen eikä sormi jää raon väliin.`,
    },
    safety: {
      title: 'Turvallisuus: kansi ja reunat',
      text: (c) =>
        `Älä asenna kanteen saranoita äläkä tukivartta: kantta ei saa pudota tai pamahtaa kiinni lapsen sormille tai päälle, eikä laatikon sisään saa jäädä suljettavaa tilaa. Laatikon sisään ei saa jäädä tilaa, johon lapsi voi kiivetä ja jäädä loukkuun. ` +
        `Pidä kansi kevyenä (kokonaiskorkeus ${c.mm(c.total)} mm) ja tuuleta laatikko: poraa seinälautojen yläosaan pari tuuletusreikää (Ø 30 mm) ja hio reunat pyöreiksi. ` +
        'Pyöristä kannen kulmat ja kaikki särmät vähintään 5 mm:n säteelle ja hio ne täysin sileiksi.',
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat, myös laatikon sisäpuoli, johon lapsen kädet ylettyvät. ' +
        'Käytä lapsille turvallisia, myrkyttömiä pintakäsittelyaineita: vesiohenteista lasten leluille hyväksyttyä (EN 71-3) lakkaa tai maalia, tai luonnonöljyä. Anna kuivua tuulettuvassa tilassa ennen käyttöä.',
    },
  },
};

const en: ToyBoxTexts = {
  name: 'Toy box',
  description:
    'A low toy box with a loose lid: no hinges, so the lid cannot trap fingers. Length, depth and height (in board courses) adjustable.',
  params: {
    length: 'Length',
    depth: 'Depth',
    height: 'Height',
    heightHelp: 'The wall height comes in 145 mm board courses: 290, 435 or 580 mm. The floor and lid add 44 mm to the overall height.',
  },
  parts: { floor: 'Floor board', post: 'Corner post', wallLong: 'Long wall board', wallEnd: 'End wall board', lid: 'Lid board', cleat: 'Lid locating cleat' },
  notes: {
    frame: (c) => `Wall boards to the corner posts through the board: 2 per joint (${c.frameScrews} pcs)`,
    small: (c) => `Floor and lid boards: 4 per board (${c.smallScrews} pcs)`,
    glue: 'Glue the lid cleats and corner posts as well as screwing them',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 42×42, cut four corner posts at ${c.mm(c.Hw)} mm. From 22×145, cut ${c.levels * 2} long wall boards at ${c.mm(c.L)} mm and ${c.levels * 2} end wall boards at ${c.mm(c.endLen)} mm. ` +
        `From ${c.floorProfile} boards, cut ${c.floorBoards} floor boards at ${c.mm(c.L)} mm and ${c.lidBoards} lid boards at ${c.mm(c.L)} mm so that they fill the ${c.mm(c.D)} mm depth (rip the outermost board if needed). ` +
        `From 22×45, cut two locating cleats at ${c.mm(c.cleatLen)} mm. Round all corners and edges right after cutting.`,
    },
    walls: {
      title: 'Assemble the box',
      text: (c) =>
        `Screw the floor boards (${c.floorBoards}, 4 × 4×40 per board) tight against each other. Glue and screw the corner posts onto the floor in the inside corners and fix the wall boards to the outside of them: ${c.levels} boards stacked without a gap, the end boards between the long walls. ` +
        'Pre-drill and use 2 × 4.5×50 in each joint. Measure the diagonals: when they match, the box is square.',
    },
    lid: {
      title: 'Make the loose lid',
      text: (c) =>
        `Lay the lid boards tight against each other on top of the box and screw them to the two locating cleats (${c.mm(c.cleatLen)} mm) under the lid, the cleats inside the walls with 3 mm clearance, ${c.mm(c.L - 2 * 22 - 2 * 3 - 2 * 22)} mm apart. ` +
        'The lid is not fixed to the box in any way: it lifts straight off. Cut two hand grips in the lid (saw and sand them round) so a child can get a hold and no finger is left in a gap.',
    },
    safety: {
      title: 'Safety: lid and edges',
      text: (c) =>
        `Do not fit hinges or a lid stay: the lid must not fall or slam shut on a child's fingers or head, and the box must not become a closable space. There must be no space inside that a child can climb into and get trapped in. ` +
        `Keep the lid light (overall height ${c.mm(c.total)} mm) and ventilate the box: drill a couple of ventilation holes (Ø 30 mm) near the top of the wall boards and sand the edges round. ` +
        'Round the corners of the lid and all edges to a radius of at least 5 mm and sand them perfectly smooth.',
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces, including the inside, where little hands reach. ' +
        'Use child-safe, non-toxic finishes: a water-based varnish or paint approved for toys (EN 71-3), or a natural oil. Let it dry in a ventilated room before use.',
    },
  },
};

export const TOY_BOX_TEXTS: Record<Lang, ToyBoxTexts> = { fi, en };
