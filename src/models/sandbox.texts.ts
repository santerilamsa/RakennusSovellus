import type { Lang } from '../i18n/lang';

// Hiekkalaatikon tekstit kielittäin. Laskenta on sandbox.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface SandboxTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  W: number;
  /** Seinän korkeus (hiekan reuna). */
  Hw: number;
  /** Kokonaiskorkeus istuinlaudan yläpintaan. */
  total: number;
  /** Seinälautakerroksia. */
  levels: number;
  /** Päätyseinälaudan pituus. */
  endLen: number;
  /** Päätyistuinlaudan pituus. */
  seatEndLen: number;
  posts: number;
  /** Välipystyjä per pitkä sivu ja per pääty. */
  midLong: number;
  midEnd: number;
  wallScrews: number;
  seatScrews: number;
  /** Seinälautoja yhteensä. */
  boards: number;
}

type Text = (c: SandboxTextCtx) => string;

export interface SandboxTexts {
  name: string;
  description: string;
  params: { length: string; width: string; height: string; heightHelp: string };
  parts: { post: string; wallLong: string; wallEnd: string; seatLong: string; seatEnd: string };
  notes: { screw: Text };
  steps: {
    cut: { title: string; text: Text };
    walls: { title: string; text: Text };
    seat: { title: string; text: Text };
    place: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: SandboxTexts = {
  name: 'Hiekkalaatikko',
  description:
    'Hiekkalaatikko, jonka reunalla kiertää istuinlauta joka sivulla. Pituus, leveys ja reunan korkeus (lautakerroksina) säädettävissä.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Reunan korkeus',
    heightHelp: 'Reunan korkeus tulee 145 mm:n lautakerroksina: 290 tai 435 mm. Istuinlauta tulee reunan päälle, joten kokonaiskorkeus on 22 mm enemmän.',
  },
  parts: { post: 'Pysty', wallLong: 'Pitkä seinälauta', wallEnd: 'Päätyseinälauta', seatLong: 'Pitkä istuinlauta', seatEnd: 'Päätyistuinlauta' },
  notes: {
    screw: (c) => `Seinälaudat pystyihin laudan läpi 2 / liitos ja istuinlaudat pystyihin 2 / pysty, ${c.posts} pystyä (${c.wallScrews + c.seatScrews} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta ${c.posts} pystyä ${c.mm(c.Hw)} mm. Sahaa 22×145-laudasta ${c.levels * 2} pitkää seinälautaa ${c.mm(c.L)} mm, ${c.levels * 2} päätyseinälautaa ${c.mm(c.endLen)} mm, kaksi pitkää istuinlautaa ${c.mm(c.L)} mm ja kaksi päätyistuinlautaa ${c.mm(c.seatEndLen)} mm. ` +
        'Käytä ulkokäyttöön painekyllästettyä puuta, joka on hyväksytty leikki- ja oleskelukäyttöön, tai kestävää kotimaista mäntyä. Pyöristä istuinlautojen kulmat ja kaikki särmät heti sahauksen jälkeen: lapsen kohdalla ei saa jäädä teräviä kulmia tai rimpuilevia sälöjä.',
    },
    walls: {
      title: 'Kokoa seinät',
      text: (c) =>
        `Ruuvaa seinälaudat pystyjen ulkopuolelle: ${c.levels} lautaa päällekkäin ilman rakoa, pystyjen yläpäät seinän yläreunan tasalla (${c.mm(c.Hw)} mm). ` +
        `Pitkillä sivuilla on ${c.midLong} ja päädyissä ${c.midEnd} välipystyä kulmapystyjen lisäksi. Aloita yhdestä päädystä, nosta toinen pääty paikalleen ${c.mm(c.L)} mm:n päähän ja kiinnitä pitkät seinät. ` +
        'Esiporaa ja käytä 2 × 4,5×50 jokaiseen liitokseen. Mittaa lävistäjät: kun ne ovat yhtä pitkät, laatikko on suorakulmainen.',
    },
    seat: {
      title: 'Asenna istuinlaudat',
      text: (c) =>
        `Aseta pitkät istuinlaudat (${c.mm(c.L)} mm) seinien päälle ulkoreuna seinän ulkopinnan tasalle ja päätyistuinlaudat (${c.mm(c.seatEndLen)} mm) niiden väliin. ` +
        'Ruuvaa jokaiseen pystyyn 2 × 4,5×50 laudan läpi ja upota ruuvinkannat pinnan alle. Istuinlaudan sisäreuna ulottuu hiekan päälle, jolloin laudalle on hyvä istua ja asetella hiekkaleluja. ' +
        'Pyöristä kulmat ja särmät (säde vähintään 10 mm).',
    },
    place: {
      title: 'Aseta paikalleen',
      text: (c) =>
        `Valitse tasainen paikka, jossa on osa päivästä varjoa. Aseta laatikko (${c.mm(c.L)} × ${c.mm(c.W)} mm) paikalleen ja tasaa se vesivaakaa käyttäen. ` +
        'Poista nurmi laatikon alta, levitä pohjalle vettä läpäisevä kuitukangas (ei muovia), jotta sadevesi valuu pois ja rikkaruohot eivät nouse, ja täytä laatikko puhtaalla leikkihiekalla. ' +
        'Peitä hiekkalaatikko yöksi kannella tai verkolla, jotta eläimet eivät käytä sitä.',
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: (c) =>
        `Hio istuinlaudat ja seinien yläreunat sileiksi: ne ovat ${c.mm(c.total)} mm:n korkeudella, joten lapset istuvat ja nojaavat niihin. ` +
        'Käytä lapsille turvallisia, myrkyttömiä pintakäsittelyaineita: luonnonöljyä tai vesiohenteista lasten leluille hyväksyttyä (EN 71-3) maalia. Anna kuivua tuulettuvassa tilassa ennen kuin lapset pääsevät leikkimään.',
    },
  },
};

const en: SandboxTexts = {
  name: 'Sandbox',
  description:
    'A sandbox with a seat board running around the rim on every side. Length, width and rim height (in board courses) adjustable.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Rim height',
    heightHelp: 'The rim height comes in 145 mm board courses: 290 or 435 mm. The seat board sits on top of the rim, so the overall height is 22 mm more.',
  },
  parts: { post: 'Post', wallLong: 'Long wall board', wallEnd: 'End wall board', seatLong: 'Long seat board', seatEnd: 'End seat board' },
  notes: {
    screw: (c) => `Wall boards to the posts through the board, 2 per joint, and seat boards to the posts, 2 per post, ${c.posts} posts (${c.wallScrews + c.seatScrews} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut ${c.posts} posts at ${c.mm(c.Hw)} mm. From 22×145, cut ${c.levels * 2} long wall boards at ${c.mm(c.L)} mm, ${c.levels * 2} end wall boards at ${c.mm(c.endLen)} mm, two long seat boards at ${c.mm(c.L)} mm and two end seat boards at ${c.mm(c.seatEndLen)} mm. ` +
        'Use pressure-treated wood approved for play and sitting areas outdoors, or durable local pine. Round the corners of the seat boards and all edges right after cutting: there must be no sharp corners or splinters where a child can reach.',
    },
    walls: {
      title: 'Assemble the walls',
      text: (c) =>
        `Screw the wall boards to the outside of the posts: ${c.levels} boards stacked without a gap, with the tops of the posts flush with the top of the wall (${c.mm(c.Hw)} mm). ` +
        `The long sides have ${c.midLong} and the ends ${c.midEnd} intermediate posts in addition to the corner posts. Start with one end, stand the other end ${c.mm(c.L)} mm away and fix the long walls. ` +
        'Pre-drill and use 2 × 4.5×50 in each joint. Measure the diagonals: when they match, the box is square.',
    },
    seat: {
      title: 'Fit the seat boards',
      text: (c) =>
        `Lay the long seat boards (${c.mm(c.L)} mm) on the walls with the outer edge flush with the outer face of the wall, and the end seat boards (${c.mm(c.seatEndLen)} mm) between them. ` +
        'Screw each post with 2 × 4.5×50 through the board and countersink the screw heads. The inner edge of the seat reaches over the sand, so it is a good place to sit and to line up sand toys. ' +
        'Round the corners and edges (radius at least 10 mm).',
    },
    place: {
      title: 'Put it in place',
      text: (c) =>
        `Choose a level spot with some shade during the day. Set the box (${c.mm(c.L)} × ${c.mm(c.W)} mm) in place and level it with a spirit level. ` +
        'Remove the turf under the box, lay permeable landscape fabric on the ground (not plastic) so rain drains away and weeds stay down, and fill the box with clean play sand. ' +
        'Cover the sandbox with a lid or net overnight so animals do not use it.',
    },
    finish: {
      title: 'Sand and finish',
      text: (c) =>
        `Sand the seat boards and the top edges smooth: they are at ${c.mm(c.total)} mm, so children sit and lean on them. ` +
        'Use child-safe, non-toxic finishes: natural oil or a water-based paint approved for toys (EN 71-3). Let it dry in a ventilated space before the children play.',
    },
  },
};

export const SANDBOX_TEXTS: Record<Lang, SandboxTexts> = { fi, en };
