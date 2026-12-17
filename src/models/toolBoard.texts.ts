import type { Lang } from '../i18n/lang';

// Työkalutaulun tekstit kielittäin. Laskenta on toolBoard.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface ToolBoardTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  H: number;
  /** Taulun paksuus seinästä. */
  depth: number;
  cleats: number;
  /** Kiinnityspuiden keskilinjan etäisyys taulun reunasta. */
  cleatInset: number;
  boards: number;
  boardWidth: number;
  boardGap: number;
  /** Listojen alareunat lattiasta (taulun alareunasta). */
  ledgeBottoms: number[];
  boardScrews: number;
  ledgeScrews: number;
  wallScrews: number;
  /** Seinäruuvien etäisyys ylä- ja alareunasta. */
  wallScrewInset: number;
}

type Text = (c: ToolBoardTextCtx) => string;

export interface ToolBoardTexts {
  name: string;
  description: string;
  params: { width: string; height: string };
  parts: { cleat: string; backBoard: string; ledge: string };
  notes: { screw40: Text; screw50: Text; screw120: Text; wallPlug: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    boards: { title: string; text: Text };
    ledges: { title: string; text: Text };
    finish: { title: string; text: Text };
    mount: { title: string; text: Text };
  };
}

const fi: ToolBoardTexts = {
  name: 'Työkalutaulu',
  description:
    'Seinälle kiinnitettävä työkalutaulu: taustalaudat pystysuorien kiinnityspuiden päällä ja kaksi listaa vasaroille, ruuvimeisseleille ja pihdeille. Kiinnitys seinään tulpilla.',
  params: { width: 'Leveys', height: 'Korkeus' },
  parts: { cleat: 'Kiinnityspuu', backBoard: 'Taustalauta', ledge: 'Työkalulista' },
  notes: {
    screw40: (c) => `Taustalaudat kiinnityspuihin: 2 / liitos (${c.boardScrews} kpl)`,
    screw50: (c) => `Työkalulistat taustalautojen läpi: n. 250 mm:n välein (${c.ledgeScrews} kpl)`,
    screw120: (c) => `Seinäkiinnitys: 2 / kiinnityspuu laudan läpi (${c.wallScrews} kpl; tai seinämateriaalin mukainen ruuvi)`,
    wallPlug: 'Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta ${c.cleats} kiinnityspuuta ${c.mm(c.H)} mm. Sahaa 22×${c.boardWidth}-laudasta ${c.boards} taustalautaa ${c.mm(c.W)} mm ja 22×95-laudasta 2 työkalulistaa ${c.mm(c.W)} mm. ` +
        'Merkitse katkaisut kulmaviivaimella: suorat päät pitävät taulun suorassa.',
    },
    mark: {
      title: 'Merkitse kiinnityspuut',
      text: (c) =>
        `Laita taustalaudat vierekkäin lattialle takapuoli ylöspäin ja merkitse kiinnityspuiden paikat: ${c.cleats === 3 ? 'yksi keskelle ja muut ' : ''}${c.mm(c.cleatInset)} mm:n päähän taulun molemmista reunoista (kiinnityspuun keskilinja). ` +
        `Merkitse samalla seinäruuvien paikat kiinnityspuihin ${c.mm(c.wallScrewInset)} mm:n päähän ylä- ja alareunasta. Taulun leveys on ${c.mm(c.W)} mm ja korkeus ${c.mm(c.H)} mm.`,
    },
    boards: {
      title: 'Kokoa tausta',
      text: (c) =>
        `Asettele ${c.boards} taustalautaa ${c.boardGap < 0.5 ? 'tiiviisti vierekkäin' : `vierekkäin pienin raoin (rako n. ${c.mm(c.boardGap)} mm)`} ja laita kiinnityspuut niiden päälle merkkien kohdalle niin, että kiinnityspuiden päät ovat taulun ylä- ja alareunan tasalla. ` +
        `Ruuvaa jokainen lauta jokaiseen kiinnityspuuhun 2 × 4×40 esiporattuna (${c.boardScrews} kpl). Tarkista kulmaviivaimella, että reunat ovat suorassa.`,
    },
    ledges: {
      title: 'Asenna työkalulistat',
      text: (c) =>
        `Merkitse työkalulistojen alareunat: ${c.ledgeBottoms.map((y) => c.mm(y)).join(' mm ja ')} mm taulun alareunasta. Ruuvaa listat taustalautojen läpi (takapuolelta) 4,5×50-ruuveilla noin 250 mm:n välein kiinnityspuiden väleistä ja ulkopuolelta ` +
        `(${c.ledgeScrews} kpl yhteensä) niin, että listan leveä puoli (95 mm) työntyy ulos taulusta ja listat ovat vaakasuorassa. Listoihin voi myöhemmin porata reikiä ruuvimeisselien varsille.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja listojen päät (karkeus 80 → 120), ettei tavaroita tai käsiä naarmuunnu. Käsittele taulu maalilla tai öljyllä ennen seinälle nostamista, ' +
        'ja piirrä halutessasi työkalujen ääriviivat listoille tai laudoille: sitten näet heti, mikä puuttuu.',
    },
    mount: {
      title: 'Kiinnitä seinään',
      text: (c) =>
        `Nosta taulu seinää vasten ja tarkista vesivaa'alla, että se on vaakasuorassa. Merkitse kiinnityspuiden läpi ${c.wallScrews} reiän paikat (${c.wallScrewInset} mm ylä- ja alareunasta) ja poraa ne seinään. ` +
        'Betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, kipsilevyseinään ruuvi runkotolppaan, puuseinään ruuvi suoraan. ' +
        `Kiinnitä ${c.wallScrews} × 6×120-ruuvilla laudan ja kiinnityspuun läpi. Taulu työntyy listoineen ${c.mm(c.depth)} mm seinästä: varaa sen eteen tilaa. Ripusta painavimmat työkalut alimmille listoille.`,
    },
  },
};

const en: ToolBoardTexts = {
  name: 'Tool board',
  description:
    'A wall-mounted tool board: back boards on vertical fixing battens and two ledges for hammers, screwdrivers and pliers. Fixed to the wall with wall plugs.',
  params: { width: 'Width', height: 'Height' },
  parts: { cleat: 'Fixing batten', backBoard: 'Back board', ledge: 'Tool ledge' },
  notes: {
    screw40: (c) => `Back boards to the battens: 2 per joint (${c.boardScrews} pcs)`,
    screw50: (c) => `Tool ledges through the back boards: about every 250 mm (${c.ledgeScrews} pcs)`,
    screw120: (c) => `Wall anchoring: 2 per batten through the board (${c.wallScrews} pcs; or a screw suited to the wall material)`,
    wallPlug: 'Wall anchoring: choose the plug to suit the wall material',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut ${c.cleats} fixing battens at ${c.mm(c.H)} mm. From 22×${c.boardWidth}, cut ${c.boards} back boards at ${c.mm(c.W)} mm, and from 22×95, 2 tool ledges at ${c.mm(c.W)} mm. ` +
        'Mark every crosscut with a try square: square ends keep the board square.',
    },
    mark: {
      title: 'Mark the battens',
      text: (c) =>
        `Lay the back boards side by side on the floor, back side up, and mark the batten positions: ${c.cleats === 3 ? 'one in the middle and the others ' : ''}${c.mm(c.cleatInset)} mm from each edge of the board (centre line of the batten). ` +
        `At the same time mark the wall screw positions on the battens, ${c.mm(c.wallScrewInset)} mm from the top and bottom edges. The board is ${c.mm(c.W)} mm wide and ${c.mm(c.H)} mm high.`,
    },
    boards: {
      title: 'Assemble the back',
      text: (c) =>
        `Lay ${c.boards} back boards side by side ${c.boardGap < 0.5 ? 'tight against each other' : `with small gaps (about ${c.mm(c.boardGap)} mm)`} and put the battens over them on the marks, with the batten ends flush with the top and bottom of the board. ` +
        `Screw each board to each batten with 2 × 4×40, pre-drilled (${c.boardScrews} pcs). Check with a try square that the edges are square.`,
    },
    ledges: {
      title: 'Fit the tool ledges',
      text: (c) =>
        `Mark the lower edges of the tool ledges: ${c.ledgeBottoms.map((y) => c.mm(y)).join(' mm and ')} mm from the bottom of the board. Screw the ledges from the back through the back boards with 4.5×50 screws about every 250 mm, between and outside the battens ` +
        `(${c.ledgeScrews} in total) so the wide face (95 mm) of each ledge sticks out from the board and the ledges are level. You can drill holes in a ledge later for screwdriver handles.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and the ledge ends (80 → 120 grit) so they do not scratch tools or hands. Paint or oil the board before lifting it onto the wall, ' +
        'and if you like, draw the outlines of the tools on the ledges or boards: then you see at once what is missing.',
    },
    mount: {
      title: 'Fix to the wall',
      text: (c) =>
        `Hold the board against the wall and check with a spirit level that it is level. Mark ${c.wallScrews} holes through the battens (${c.wallScrewInset} mm from the top and bottom edges) and drill them into the wall. ` +
        'In concrete or brick, an 8 mm hole and a wall plug; in plasterboard, screw into a stud; in a timber wall, screw straight in. ' +
        `Fasten with ${c.wallScrews} × 6×120 screws through the board and the batten. With the ledges the board sticks out ${c.mm(c.depth)} mm from the wall: leave room in front of it. Hang the heaviest tools on the lowest ledge.`,
    },
  },
};

export const TOOL_BOARD_TEXTS: Record<Lang, ToolBoardTexts> = { fi, en };
