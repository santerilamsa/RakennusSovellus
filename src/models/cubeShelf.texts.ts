import type { Lang } from "../i18n/lang";

// Kuutiohyllyn tekstit kielittäin. Laskenta on cubeShelf.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (CubeShelfTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface CubeShelfTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  cols: number;
  rows: number;
  cells: number;
  /** Lokeron sisämitta. */
  C: number;
  W: number;
  H: number;
  D: number;
  /** Välisienän syvyys. */
  Dd: number;
  /** Sivujen väli. */
  Wi: number;
  boardLabel: string;
  /** Halkaistaanko laudat syvyyteen. */
  ripped: boolean;
  sideCount: number;
  shelfCount: number;
  dividerCount: number;
  railH: number;
  /** Sokkelin korkeus (0 = ei sokkelia). */
  P: number;
  plinthLabel: string;
  plinthRipped: boolean;
  plinthSetback: number;
  plinthEndScrews: number;
  plinthTopScrews: number;
  /** Vaakatasojen alapintojen väli. */
  pitch: number;
  /** Vaakatasojen alapinnat lattiasta alhaalta ylös. */
  shelfBottoms: number[];
  /** Välisienien vasemmat pinnat vasemman sivun sisäpinnasta. */
  dividerOffsets: number[];
  /** Ruuveja laudan päätä kohden. */
  perEnd: number;
  sideScrews: number;
  dividerScrews: number;
  railEndScrews: number;
  railTopScrews: number;
  railDividerScrews: number;
  wallScrews: number;
  diagonal: number;
  loadPerCell: number;
}

type Text = (c: CubeShelfTextCtx) => string;

export interface CubeShelfTexts {
  name: string;
  description: string;
  params: {
    columns: string;
    rows: string;
    cell: string;
    cellHelp: string;
    depth: string;
    depthHelp: string;
    plinth: string;
    plinthHelp: string;
  };
  parts: {
    side: string;
    shelf: string;
    divider: string;
    plinth: string;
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
    dividers: { title: string; text: Text };
    rail: { title: string; text: Text };
    finish: { title: string; text: Text };
    anchor: { title: string; text: Text };
  };
}

/** "a, b ja c" / "a, b and c" */
const list = (items: string[], and: string) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;

const fi: CubeShelfTexts = {
  name: "Kuutiohylly",
  description:
    "Avoin lokerohylly täyspuisista laudoista: valitse lokeroiden määrä ja koko. Sopii kirjoille, koreille ja laatikoille, matalana myös penkiksi tai tilanjakajaksi.",
  params: {
    columns: "Sarakkeet",
    rows: "Rivit",
    cell: "Lokeron koko",
    cellHelp:
      "Lokeron sisämitta leveys- ja korkeussuunnassa. 330 mm sopii tavallisille säilytyskoreille.",
    depth: "Syvyys",
    depthHelp:
      "Laudan leveys. Jos syvyys ei ole lautakoko (120, 145 tai 195 mm), laudat halkaistaan.",
    plinth: "Sokkeli",
    plinthHelp:
      "Sokkelin korkeus alimman lokerorivin alla. 0 = ei sokkelia (alle 40 mm ei tehdä sokkelia).",
  },
  parts: {
    side: "Sivu",
    shelf: "Vaakataso",
    divider: "Välisienä",
    plinth: "Sokkelilauta",
    backRail: "Takarima",
  },
  notes: {
    screw50: (c) =>
      `Sivujen ja vaakatasojen läpi laudan päihin: ${c.perEnd} / pää (${c.sideScrews + c.dividerScrews + c.railEndScrews + c.plinthEndScrews} kpl)`,
    screw40: (c) =>
      `Ylin vaakataso ja takarima sekä riman läpi välisieniin${c.P > 0 ? ", alin taso sokkeliin" : ""} (${c.railTopScrews + c.railDividerScrews + c.plinthTopScrews} kpl)`,
    glue: "Jokaiseen päätypuuliitokseen: liima kantaa ruuvien kanssa",
    screw120:
      "Seinäkiinnitys takariman läpi (tai seinämateriaalin mukainen ruuvi)",
    wallPlug: "Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan",
  },
  steps: {
    cut: {
      title: "Sahaa osat",
      text: (c) =>
        (c.ripped
          ? `Halkaise ${c.boardLabel}-laudat ${c.mm(c.D)} mm leveiksi. `
          : "") +
        `Sahaa ${c.boardLabel}-laudasta ${c.sideCount} sivua ${c.mm(c.H)} mm ja ${c.shelfCount} vaakatasoa ${c.mm(c.Wi)} mm` +
        (c.dividerCount > 0
          ? ` sekä ${c.dividerCount} välisienää ${c.mm(c.C)} mm, jotka kavennetaan ${c.mm(c.Dd)} mm leveiksi`
          : "") +
        `. Sahaa 22×70-laudasta takarima ${c.mm(c.Wi)} mm` +
        (c.P > 0
          ? ` ja ${c.plinthRipped ? `${c.mm(c.P)} mm leveäksi halkaistusta ` : ""}${c.plinthLabel}-laudasta 2 sokkelilautaa ${c.mm(c.Wi)} mm`
          : "") +
        ". Samanpituiset osat kannattaa sahata pysäytintä vasten: lokerot ovat tasakokoisia vain, jos osat ovat täsmälleen yhtä pitkiä.",
    },
    mark: {
      title: "Merkitse liitokset",
      text: (c) =>
        `Aseta sivut vierekkäin alapäät tasan ja merkitse molempiin vaakatasojen alapinnat lattiasta: ${list(
          c.shelfBottoms.map((y) => c.mm(y)),
          "ja",
        )} mm ` +
        `(tasojen väli ${c.mm(c.pitch)} mm). Vedä kulmaviivaimella viiva yli koko syvyyden ja merkitse ruuvien paikat 11 mm viivan yläpuolelle.` +
        (c.dividerOffsets.length > 0
          ? ` Merkitse vaakatasoihin välisienien vasemmat reunat laudan päästä mitattuna: ${list(
              c.dividerOffsets.map((x) => c.mm(x)),
              "ja",
            )} mm. ` +
            "Merkitse välit kaikkiin tasoihin samalla kertaa, niin sienät tulevat suoraan päällekkäin."
          : ""),
    },
    frame: {
      title: "Kokoa runko",
      text: (c) =>
        "Esiporaa sivuihin merkkien kohdalle reiät ja upota ne. Levitä liimaa vaakatason päähän, purista sivu kiinni ja ruuvaa " +
        `${c.perEnd} × 4,5×50 jokaiseen päähän. Aloita alimmasta ja ylimmästä tasosta, tarkista kulmaviivaimella ja ` +
        `lävistäjistä (n. ${c.mm(c.diagonal)} mm), että runko on suorakulmainen, ja kiinnitä sitten välitasot.` +
        (c.P > 0
          ? ` Kiinnitä sokkelilaudat alimman tason alle: takimmainen takareunan tasalle, etummainen ${c.mm(c.plinthSetback)} mm sisennettynä. ` +
            "Ruuvaa sivujen läpi sokkelilautojen päihin ja alimman tason läpi sokkelilautojen yläsyrjään 4×40-ruuveilla."
          : ""),
    },
    dividers: {
      title: "Asenna välisienät",
      text: (c) =>
        `Asenna ${c.dividerCount} välisienää vaakatasojen väliin merkkien kohdalle niin, että etureuna on tasojen etureunan tasalla. ` +
        `Takana jää 22 mm tila takarimalle. Liimaa päät ja ruuvaa vaakatason läpi ${c.perEnd} × 4,5×50 sienän kumpaankin päähän. ` +
        "Ylimmästä tasosta ruuvataan ylhäältä ja alimmasta alhaalta. Välitasojen sienät ruuvataan vuorotellen ylä- ja alapuolelta " +
        "hieman sivuun edellisistä ruuveista, ettei ruuvi osu toiseen.",
    },
    rail: {
      title: "Kiinnitä takarima",
      text: (c) =>
        `Aseta takarima ylimmän vaakatason alle takareunan tasalle välisienien taakse. Ruuvaa sivujen läpi riman päihin 2 × 4,5×50, ylimmän tason läpi ` +
        `riman yläsyrjään ${c.railTopScrews} × 4×40` +
        (c.railDividerScrews > 0
          ? ` ja riman läpi jokaiseen ylimmän rivin välisienään 1 × 4×40`
          : "") +
        ". Rima jäykistää rungon: ilman takaseinää lokerohylly pääsee kiertymään sivusuunnassa.",
    },
    finish: {
      title: "Viimeistely",
      text: () =>
        "Pyyhi pursunut liima märällä rievulla heti tai vuole se kuivuttua. Hio pinnat ja pyöristä särmät kevyesti (karkeus 120 → 180). " +
        "Käsittele hylly kuultavalla petsillä, vahalla tai öljyllä: sisäkäytössä riittää yksi kerros, korit ja laatikot liukuvat paremmin vahatulla pinnalla.",
    },
    anchor: {
      title: "Kiinnitä seinään",
      text: (c) =>
        `Nosta hylly paikalleen ja tarkista vesivaa'alla, että se on suorassa. Poraa takariman läpi ${c.wallScrews} reikää tasaisin välein ja merkitse ne seinään. ` +
        "Betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, kipsilevyseinään ruuvi runkotolppaan, puuseinään ruuvi suoraan. " +
        `Kiinnitä ${c.wallScrews} × 6×120-ruuvilla. Kuormita lokeroita enintään noin ${c.loadPerCell} kg / lokero ja raskaimmat tavarat alariveille.`,
    },
  },
};

const en: CubeShelfTexts = {
  name: "Cube shelf",
  description:
    "An open cube storage shelf made from solid boards: choose the number and size of the cubes. Fits books, baskets and boxes; built low, it works as a bench or room divider.",
  params: {
    columns: "Columns",
    rows: "Rows",
    cell: "Cube size",
    cellHelp:
      "Inside width and height of one cube. 330 mm fits common storage baskets.",
    depth: "Depth",
    depthHelp:
      "Board width. If the depth is not a stock board width (120, 145 or 195 mm), the boards are ripped.",
    plinth: "Plinth",
    plinthHelp:
      "Height of the plinth under the bottom row. 0 = no plinth (below 40 mm, no plinth is made).",
  },
  parts: {
    side: "Side",
    shelf: "Shelf board",
    divider: "Divider",
    plinth: "Plinth board",
    backRail: "Back rail",
  },
  notes: {
    screw50: (c) =>
      `Through the sides and shelves into the board ends: ${c.perEnd} per end (${c.sideScrews + c.dividerScrews + c.railEndScrews + c.plinthEndScrews} pcs)`,
    screw40: (c) =>
      `Top shelf to back rail and through the rail into the dividers${c.P > 0 ? ", bottom shelf to plinth" : ""} (${c.railTopScrews + c.railDividerScrews + c.plinthTopScrews} pcs)`,
    glue: "Every end grain joint: the glue carries the load together with the screws",
    screw120:
      "Wall anchoring through the back rail (or a screw suited to the wall material)",
    wallPlug: "Wall anchoring: choose the plug to suit the wall material",
  },
  steps: {
    cut: {
      title: "Cut the parts",
      text: (c) =>
        (c.ripped
          ? `Rip the ${c.boardLabel} boards to ${c.mm(c.D)} mm wide. `
          : "") +
        `From ${c.boardLabel}, cut ${c.sideCount} sides at ${c.mm(c.H)} mm and ${c.shelfCount} shelf boards at ${c.mm(c.Wi)} mm` +
        (c.dividerCount > 0
          ? `, plus ${c.dividerCount} dividers at ${c.mm(c.C)} mm, ripped to ${c.mm(c.Dd)} mm wide`
          : "") +
        `. From 22×70, cut the back rail at ${c.mm(c.Wi)} mm` +
        (c.P > 0
          ? ` and from ${c.plinthRipped ? `${c.plinthLabel} ripped to ${c.mm(c.P)} mm` : c.plinthLabel}, 2 plinth boards at ${c.mm(c.Wi)} mm`
          : "") +
        ". Cut parts of equal length against a stop block: the cubes only come out even if the parts are exactly the same length.",
    },
    mark: {
      title: "Mark the joints",
      text: (c) =>
        `Lay the sides next to each other with the lower ends flush and mark the undersides of the shelves on both, measured from the floor: ${list(
          c.shelfBottoms.map((y) => c.mm(y)),
          "and",
        )} mm ` +
        `(${c.mm(c.pitch)} mm apart). Draw a line across the full depth with a try square and mark the screw holes 11 mm above it.` +
        (c.dividerOffsets.length > 0
          ? ` On the shelf boards, mark the left edges of the dividers measured from the board end: ${list(
              c.dividerOffsets.map((x) => c.mm(x)),
              "and",
            )} mm. ` +
            "Mark all shelves at once so the dividers line up vertically."
          : ""),
    },
    frame: {
      title: "Assemble the frame",
      text: (c) =>
        "Pre-drill and countersink the holes in the sides at the marks. Spread glue on the end of a shelf, clamp the side in place and drive " +
        `${c.perEnd} × 4.5×50 into each end. Start with the bottom and top shelves, check with a try square and by measuring the ` +
        `diagonals (about ${c.mm(c.diagonal)} mm) that the frame is square, then fasten the middle shelves.` +
        (c.P > 0
          ? ` Fit the plinth boards under the bottom shelf: the back one flush with the back edge, the front one set back ${c.mm(c.plinthSetback)} mm. ` +
            "Screw through the sides into the plinth board ends and through the bottom shelf into the top edge of the plinth boards with 4×40 screws."
          : ""),
    },
    dividers: {
      title: "Install the dividers",
      text: (c) =>
        `Fit ${c.dividerCount} dividers between the shelves at the marks with the front edge flush with the shelves. ` +
        `A 22 mm space is left at the back for the back rail. Glue the ends and drive ${c.perEnd} × 4.5×50 through the shelf into each end of the divider. ` +
        "Screw down through the top shelf and up through the bottom shelf. On the middle shelves, screw alternately from above and below, " +
        "slightly offset from the previous screws so they do not collide.",
    },
    rail: {
      title: "Fit the back rail",
      text: (c) =>
        `Place the back rail under the top shelf, flush with the back edge and behind the dividers. Drive 2 × 4.5×50 through the sides into the rail ends and ` +
        `${c.railTopScrews} × 4×40 through the top shelf into the top edge of the rail` +
        (c.railDividerScrews > 0
          ? `, and 1 × 4×40 through the rail into each top-row divider`
          : "") +
        ". The rail stiffens the frame: without a back panel, a cube shelf can rack sideways.",
    },
    finish: {
      title: "Finishing",
      text: () =>
        "Wipe off squeezed-out glue right away with a damp cloth or pare it off once dry. Sand the surfaces and lightly round the edges (120 → 180 grit). " +
        "Finish with a translucent stain, wax or oil: one coat is enough indoors, and baskets and boxes slide better on a waxed surface.",
    },
    anchor: {
      title: "Anchor to the wall",
      text: (c) =>
        `Set the shelf in place and check with a spirit level that it is plumb. Drill ${c.wallScrews} evenly spaced holes through the back rail and mark them on the wall. ` +
        "In concrete or brick, an 8 mm hole and a wall plug; in plasterboard, screw into a stud; in a timber wall, screw straight in. " +
        `Fasten with ${c.wallScrews} × 6×120 screws. Load the cubes with at most about ${c.loadPerCell} kg each and keep the heaviest items on the bottom rows.`,
    },
  },
};

export const CUBE_SHELF_TEXTS: Record<Lang, CubeShelfTexts> = { fi, en };
