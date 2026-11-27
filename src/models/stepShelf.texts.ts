import type { Lang } from "../i18n/lang";

// Porrashyllyn tekstit kielittäin. Laskenta on stepShelf.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (StepShelfTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface StepShelfTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  /** Portaiden (sarakkeiden) määrä. */
  n: number;
  /** Lokeron sisämitta. */
  C: number;
  W: number;
  H: number;
  D: number;
  boardLabel: string;
  ripped: boolean;
  /** Pystylaudat pituuksittain, pisimmät ensin. */
  uprights: { count: number; length: number }[];
  shelfCount: number;
  cells: number;
  /** Vaakatasojen alapintojen väli. */
  pitch: number;
  /** Vaakatasojen alapinnat lattiasta korkeimmassa sarakkeessa (ylintä lukuun ottamatta). */
  marks: number[];
  perEnd: number;
  shelfScrews: number;
  railEndScrews: number;
  railTopScrews: number;
  wallScrews: number;
  /** Yhden sarakkeen (korkein) lävistäjä. */
  diagonal: number;
  heightToDepth: number;
  loadPerCell: number;
}

type Text = (c: StepShelfTextCtx) => string;

export interface StepShelfTexts {
  name: string;
  description: string;
  params: {
    steps: string;
    stepsHelp: string;
    cell: string;
    cellHelp: string;
    depth: string;
    depthHelp: string;
  };
  parts: {
    upright: (cells: number) => string;
    shelf: string;
    backRail: string;
  };
  notes: {
    screw50: Text;
    screw40: Text;
    glue: string;
    screw120: string;
    wallPlug: string;
  };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    frame: { title: string; text: Text };
    rails: { title: string; text: Text };
    finish: { title: string; text: Text };
    anchor: { title: string; text: Text };
  };
}

/** "a, b ja c" / "a, b and c" */
const list = (items: string[], and: string) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;

const fi: StepShelfTexts = {
  name: "Porrashylly",
  description:
    "Porrastettu lokerohylly täyspuisista laudoista: korkein sarake vasemmalla, jokainen seuraava lokeron verran matalampi. Toimii kirjahyllynä tai tilanjakajana.",
  params: {
    steps: "Portaat",
    stepsHelp:
      "Sarakkeiden määrä. Korkeimmassa sarakkeessa on yhtä monta lokeroa.",
    cell: "Lokeron koko",
    cellHelp: "Lokeron sisämitta leveys- ja korkeussuunnassa.",
    depth: "Syvyys",
    depthHelp:
      "Laudan leveys. Jos syvyys ei ole lautakoko (120, 145 tai 195 mm), laudat halkaistaan.",
  },
  parts: {
    upright: (cells) => `Pystylauta (${cells} lok.)`,
    shelf: "Vaakataso",
    backRail: "Takarima",
  },
  notes: {
    screw50: (c) =>
      `Pystylautojen läpi vaakatasojen ja rimojen päihin (${c.shelfScrews + c.railEndScrews} kpl)`,
    screw40: (c) =>
      `Ylimmät vaakatasot takarimoihin: 2 / rima (${c.railTopScrews} kpl)`,
    glue: "Jokaiseen päätypuuliitokseen: liima kantaa ruuvien kanssa",
    screw120: "Seinäkiinnitys korkeimman sarakkeen takariman läpi",
    wallPlug: "Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan",
  },
  steps: {
    cut: {
      title: "Sahaa osat",
      text: (c) =>
        (c.ripped
          ? `Halkaise ${c.boardLabel}-laudat ${c.mm(c.D)} mm leveiksi. `
          : "") +
        `Sahaa ${c.boardLabel}-laudasta pystylaudat: ${list(
          c.uprights.map((u) => `${u.count} × ${c.mm(u.length)} mm`),
          "ja",
        )}. ` +
        `Sahaa samasta laudasta ${c.shelfCount} vaakatasoa ${c.mm(c.C)} mm ja 22×70-laudasta ${c.n} takarimaa ${c.mm(c.C)} mm. ` +
        "Sahaa vaakatasot ja rimat pysäytintä vasten täsmälleen samanmittaisiksi, niin lokerot ovat neliöitä ja portaat tasaisia.",
    },
    mark: {
      title: "Merkitse pystylaudat",
      text: (c) =>
        `Aseta pystylaudat vierekkäin alapäät tasan ja merkitse kaikkiin vaakatasojen alapinnat lattiasta: ${list(
          c.marks.map((y) => c.mm(y)),
          "ja",
        )} mm ` +
        `(väli ${c.mm(c.pitch)} mm) niin pitkälle kuin lauta riittää. Ylin vaakataso tulee jokaisen laudan yläpään tasalle. ` +
        "Vedä viivat kulmaviivaimella molemmille puolille: välipystyihin kiinnitetään tasoja kummaltakin puolelta.",
    },
    frame: {
      title: "Kokoa sarakkeet",
      text: (c) =>
        `Aloita korkeimmasta sarakkeesta: kaksi pisintä pystylautaa ja niiden väliin ${c.n + 1} vaakatasoa. Liimaa vaakatason päät, ` +
        `purista ja ruuvaa pystylaudan läpi ${c.perEnd} × 4,5×50 jokaiseen päähän esiporattuna. Tarkista lävistäjistä (n. ${c.mm(c.diagonal)} mm), ` +
        "että sarake on suorakulmainen. Lisää sitten seuraava pystylauta ja sen sarakkeen tasot, ja jatka portaittain oikealle. " +
        "Välipystyn läpi ruuvataan kummankin puolen tasoihin: siirrä toisen puolen ruuveja hieman, ettei ruuvi osu toiseen.",
    },
    rails: {
      title: "Kiinnitä takarimat",
      text: (c) =>
        `Aseta jokaisen sarakkeen ylimpään lokeroon takarima ylimmän vaakatason alle takareunan tasalle. Ruuvaa pystylautojen läpi riman päihin ` +
        `2 × 4,5×50 ja ylimmän tason läpi riman yläsyrjään 2 × 4×40 (yhteensä ${c.railTopScrews} kpl). ` +
        "Rimat estävät sarakkeita kiertymästä sivuttain, koska hyllyssä ei ole takaseinää.",
    },
    finish: {
      title: "Viimeistely",
      text: () =>
        "Pyyhi pursunut liima märällä rievulla heti. Hio pinnat ja pyöristä särmät kevyesti (karkeus 120 → 180), erityisesti portaiden " +
        "ulkokulmat, joihin osutaan helposti. Käsittele kuultavalla petsillä, vahalla tai öljyllä.",
    },
    anchor: {
      title: "Kiinnitä seinään",
      text: (c) =>
        `Hylly on matala syvyydeltään (korkeus on ${c.mm(c.heightToDepth)} × syvyys), joten se kaatuu helposti eteenpäin: kiinnitä korkein sarake aina seinään. ` +
        `Poraa korkeimman sarakkeen takariman läpi ${c.wallScrews} reikää ja kiinnitä ${c.wallScrews} × 6×120-ruuvilla; betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, ` +
        "kipsilevyseinään ruuvi runkotolppaan. Tilanjakajana keskellä huonetta hylly kiinnitetään kahdella lattiaan ruuvatulla puurimalla tai toiseen huonekaluun. " +
        `Kuormita enintään noin ${c.loadPerCell} kg / lokero, raskaat tavarat alas.`,
    },
  },
};

const en: StepShelfTexts = {
  name: "Step shelf",
  description:
    "A stepped cube shelf made from solid boards: the tallest column on the left, each next one a cube lower. Works as a bookcase or room divider.",
  params: {
    steps: "Steps",
    stepsHelp:
      "Number of columns. The tallest column has the same number of cubes.",
    cell: "Cube size",
    cellHelp: "Inside width and height of one cube.",
    depth: "Depth",
    depthHelp:
      "Board width. If the depth is not a stock board width (120, 145 or 195 mm), the boards are ripped.",
  },
  parts: {
    upright: (cells) => `Upright (${cells} ${cells === 1 ? "cube" : "cubes"})`,
    shelf: "Shelf board",
    backRail: "Back rail",
  },
  notes: {
    screw50: (c) =>
      `Through the uprights into the shelf and rail ends (${c.shelfScrews + c.railEndScrews} pcs)`,
    screw40: (c) =>
      `Top shelves to back rails: 2 per rail (${c.railTopScrews} pcs)`,
    glue: "Every end grain joint: the glue carries the load together with the screws",
    screw120: "Wall anchoring through the back rail of the tallest column",
    wallPlug: "Wall anchoring: choose the plug to suit the wall material",
  },
  steps: {
    cut: {
      title: "Cut the parts",
      text: (c) =>
        (c.ripped
          ? `Rip the ${c.boardLabel} boards to ${c.mm(c.D)} mm wide. `
          : "") +
        `From ${c.boardLabel}, cut the uprights: ${list(
          c.uprights.map((u) => `${u.count} × ${c.mm(u.length)} mm`),
          "and",
        )}. ` +
        `From the same board, cut ${c.shelfCount} shelf boards at ${c.mm(c.C)} mm, and from 22×70, ${c.n} back rails at ${c.mm(c.C)} mm. ` +
        "Cut the shelves and rails against a stop block to exactly the same length so the cubes are square and the steps even.",
    },
    mark: {
      title: "Mark the uprights",
      text: (c) =>
        `Lay the uprights side by side with the lower ends flush and mark the undersides of the shelves on all of them, measured from the floor: ${list(
          c.marks.map((y) => c.mm(y)),
          "and",
        )} mm ` +
        `(${c.mm(c.pitch)} mm apart) as far as each board reaches. The top shelf sits flush with the upper end of each board. ` +
        "Draw the lines on both faces with a try square: the middle uprights take shelves from both sides.",
    },
    frame: {
      title: "Assemble the columns",
      text: (c) =>
        `Start with the tallest column: the two longest uprights with ${c.n + 1} shelves between them. Glue the shelf ends, ` +
        `clamp and drive ${c.perEnd} × 4.5×50 through the upright into each end, pre-drilled. Check the diagonals (about ${c.mm(c.diagonal)} mm) ` +
        "to make sure the column is square. Then add the next upright and the shelves of its column, and continue step by step to the right. " +
        "A middle upright is screwed into shelves on both sides: offset the screws on one side slightly so they do not collide.",
    },
    rails: {
      title: "Fit the back rails",
      text: (c) =>
        `In the top cube of each column, place a back rail under the top shelf, flush with the back edge. Drive 2 × 4.5×50 through the uprights into the rail ends ` +
        `and 2 × 4×40 through the top shelf into the top edge of the rail (${c.railTopScrews} in total). ` +
        "The rails keep the columns from racking sideways, as the shelf has no back panel.",
    },
    finish: {
      title: "Finishing",
      text: () =>
        "Wipe off squeezed-out glue right away with a damp cloth. Sand the surfaces and lightly round the edges (120 → 180 grit), especially " +
        "the outer corners of the steps, which are easy to bump into. Finish with a translucent stain, wax or oil.",
    },
    anchor: {
      title: "Anchor to the wall",
      text: (c) =>
        `The shelf is shallow (height is ${c.mm(c.heightToDepth)} × depth), so it tips forward easily: always anchor the tallest column to the wall. ` +
        `Drill ${c.wallScrews} holes through the back rail of the tallest column and fasten with ${c.wallScrews} × 6×120 screws; in concrete or brick, an 8 mm hole and a wall plug, ` +
        "in plasterboard, screw into a stud. Used as a room divider in the middle of a room, fix it with two wooden battens screwed to the floor or to another piece of furniture. " +
        `Load at most about ${c.loadPerCell} kg per cube, heavy items at the bottom.`,
    },
  },
};

export const STEP_SHELF_TEXTS: Record<Lang, StepShelfTexts> = { fi, en };
