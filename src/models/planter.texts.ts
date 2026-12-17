import type { Lang } from '../i18n/lang';

// Kasvatuslaatikon tekstit kielittäin. Laskenta on planter.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface PlanterTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  W: number;
  H: number;
  /** Lautakerroksia päällekkäin. */
  levels: number;
  /** Päätylaudan pituus. */
  inner: number;
  /** Keskitukipystyjä per pitkä sivu (0 tai 1). */
  mid: number;
  /** Pystyjä yhteensä. */
  posts: number;
  screws: number;
  /** Lautoja yhteensä. */
  boards: number;
}

type Text = (c: PlanterTextCtx) => string;

export interface PlanterTexts {
  name: string;
  description: string;
  params: { length: string; width: string; height: string; heightHelp: string };
  parts: { post: string; side: string; end: string };
  notes: { screw: Text };
  steps: {
    cut: { title: string; text: Text };
    ends: { title: string; text: Text };
    sides: { title: string; text: Text };
    place: { title: string; text: Text };
    fill: { title: string; text: Text };
  };
}

const fi: PlanterTexts = {
  name: 'Kasvatuslaatikko',
  description:
    'Avopohjainen kasvatuslaatikko: kulmapystyt ja pinotut laudat. Pituus, leveys ja korkeus (lautakerroksina) säädettävissä.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Korkeus',
    heightHelp: 'Korkeus tulee 145 mm:n lautakerroksina: 290, 435 tai 580 mm. Yli 1 500 mm pitkän laatikon sivujen keskelle tulee lisätuki.',
  },
  parts: { post: 'Pysty', side: 'Pitkä sivulauta', end: 'Päätylauta' },
  notes: {
    screw: (c) => `Laudat pystyihin laudan läpi: 2 / liitos, ${c.posts} pystyä (${c.screws} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta ${c.posts} pystyä ${c.mm(c.H)} mm. Sahaa 22×145-laudasta ${c.levels * 2} pitkää sivulautaa ${c.mm(c.L)} mm ja ${c.levels * 2} päätylautaa ${c.mm(c.inner)} mm. ` +
        'Käytä ulkokäyttöön painekyllästettyä tai muuten kosteutta kestävää puuta ja merkitse katkaisut kulmaviivaimella.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Ruuvaa kummankin päädyn ${c.levels} päätylautaa kahteen pystyyn päällekkäin ilman rakoa, yläpinta pystyjen yläpäiden tasalla. ` +
        `Pystyt tulevat laudan sisäpuolelle laudan päiden tasalle, joten pystyjen ulkoreunojen väli on ${c.mm(c.inner)} mm. ` +
        'Esiporaa ja käytä 2 × 4,5×50 jokaiseen liitokseen.',
    },
    sides: {
      title: 'Asenna pitkät sivut',
      text: (c) =>
        `Nosta päädyt pystyyn ${c.mm(c.L)} mm:n päähän toisistaan (päätylautojen ulkopinnat) ja ruuvaa pitkät sivulaudat pystyjen ulkopuolelle: ${c.levels} lautaa per sivu, päät päätylautojen ulkopinnan tasalla. ` +
        (c.mid > 0
          ? `Laatikko on pitkä, joten ruuvaa kummankin pitkän sivun keskelle lisätukipysty (${c.mm(c.H)} mm) sisäpuolelle ja kiinnitä laudat siihen. `
          : '') +
        'Tarkista kulmat kulmaviivaimella ja diagonaalit mittanauhalla: kun ne ovat yhtä pitkät, laatikko on suorakulmainen.',
    },
    place: {
      title: 'Aseta paikalleen',
      text: (c) =>
        `Valitse aurinkoinen, tasainen paikka. Aseta laatikko (${c.mm(c.L)} × ${c.mm(c.W)} mm) paikalleen ja tasaa se vesivaakaa käyttäen, tarvittaessa maata kaivamalla tai pystyjen alle sepeliä lisäämällä. ` +
        'Poista nurmi laatikon alta ja levitä pohjalle rikkaruohoverkko tai pahvi.',
    },
    fill: {
      title: 'Täytä ja viimeistele',
      text: (c) =>
        `Täytä laatikko ${c.mm(c.H)} mm:n korkeuteen: alimmaksi karkeaa oksasilppua, päälle multaa ja kompostia. ` +
        'Laatikon sisäpinnalle voi kiinnittää suojakalvon, mutta älä peitä pohjaa, jotta vesi ja kastematojen kulku pysyvät vapaina. Reunat voi öljytä ulkopuolelta.',
    },
  },
};

const en: PlanterTexts = {
  name: 'Raised garden bed',
  description:
    'An open-bottomed raised bed: corner posts and stacked boards. Length, width and height (in board courses) adjustable.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Height',
    heightHelp: 'Height comes in 145 mm board courses: 290, 435 or 580 mm. A bed longer than 1,500 mm gets an extra support in the middle of the sides.',
  },
  parts: { post: 'Post', side: 'Long side board', end: 'End board' },
  notes: {
    screw: (c) => `Boards to the posts through the board: 2 per joint, ${c.posts} posts (${c.screws} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut ${c.posts} posts at ${c.mm(c.H)} mm. From 22×145, cut ${c.levels * 2} long side boards at ${c.mm(c.L)} mm and ${c.levels * 2} end boards at ${c.mm(c.inner)} mm. ` +
        'Use pressure-treated or otherwise weather-resistant wood outdoors and mark each crosscut with a try square.',
    },
    ends: {
      title: 'Assemble the ends',
      text: (c) =>
        `Screw the ${c.levels} end boards of each end to two posts, stacked without a gap, with the top flush with the top of the posts. ` +
        `The posts go on the inside of the board, flush with its ends, so the outer edges of the posts are ${c.mm(c.inner)} mm apart. ` +
        'Pre-drill and use 2 × 4.5×50 in each joint.',
    },
    sides: {
      title: 'Fit the long sides',
      text: (c) =>
        `Stand the ends up ${c.mm(c.L)} mm apart (outer faces of the end boards) and screw the long side boards to the outside of the posts: ${c.levels} boards per side, the ends flush with the outer faces of the end boards. ` +
        (c.mid > 0
          ? `The bed is long, so screw an extra support post (${c.mm(c.H)} mm) inside the middle of each long side and fix the boards to it. `
          : '') +
        'Check the corners with a try square and the diagonals with a tape: when they match, the bed is square.',
    },
    place: {
      title: 'Put it in place',
      text: (c) =>
        `Choose a sunny, level spot. Set the bed (${c.mm(c.L)} × ${c.mm(c.W)} mm) in place and level it with a spirit level, digging or adding gravel under the posts as needed. ` +
        'Remove the turf under the bed and lay weed fabric or cardboard on the ground.',
    },
    fill: {
      title: 'Fill and finish',
      text: (c) =>
        `Fill the bed to ${c.mm(c.H)} mm: coarse branch chippings at the bottom, then soil and compost on top. ` +
        'You can line the inside walls with a membrane, but leave the bottom open so water and earthworms can pass. The outside can be oiled.',
    },
  },
};

export const PLANTER_TEXTS: Record<Lang, PlanterTexts> = { fi, en };
