import type { Lang } from '../i18n/lang';

// Kompostilaatikon tekstit kielittäin. Laskenta on compostBin.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface CompostBinTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  D: number;
  /** Seinien korkeus (pystyt). */
  H: number;
  /** Kokonaiskorkeus kansi mukaan lukien. */
  total: number;
  /** Rimalautoja päällekkäin per seinä. */
  levels: number;
  /** Rako rimalautojen välissä. */
  gap: number;
  backLen: number;
  frontLen: number;
  lidCount: number;
  lidWidth: number;
  lidGap: number;
  slatScrews: number;
  guideScrews: number;
  lidScrews: number;
}

type Text = (c: CompostBinTextCtx) => string;

export interface CompostBinTexts {
  name: string;
  description: string;
  params: { width: string; depth: string; height: string; heightHelp: string };
  parts: { post: string; side: string; back: string; guide: string; front: string; lidBoard: string; lidCleat: string };
  notes: { screw50: Text; screw40: Text };
  steps: {
    cut: { title: string; text: Text };
    sides: { title: string; text: Text };
    back: { title: string; text: Text };
    guides: { title: string; text: Text };
    front: { title: string; text: Text };
    lid: { title: string; text: Text };
    place: { title: string; text: Text };
  };
}

const fi: CompostBinTexts = {
  name: 'Kompostilaatikko',
  description:
    'Rimaseinäinen kompostilaatikko: ilma kiertää raoista, etulaudat nostetaan pois kompostia otettaessa ja kansi pitää sateen loitolla.',
  params: {
    width: 'Leveys',
    depth: 'Syvyys',
    height: 'Korkeus',
    heightHelp: 'Seinän korkeus tulee rimalautojen mukaan (110 mm:n välein, 15 mm:n raot): 645, 755, 865 … Kansi lisää korkeutta 44 mm.',
  },
  parts: {
    post: 'Kulmapysty',
    side: 'Sivulauta',
    back: 'Takalauta',
    guide: 'Ohjainlista',
    front: 'Etulauta',
    lidBoard: 'Kannen lauta',
    lidCleat: 'Kannen tukilista',
  },
  notes: {
    screw50: (c) => `Sivu- ja takalaudat pystyihin laudan läpi (${c.slatScrews} kpl) sekä ohjainlistat pystyihin (${c.guideScrews} kpl)`,
    screw40: (c) => `Kannen tukilistat lautoihin laudan läpi (${c.lidScrews} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta 4 pystyä ${c.mm(c.H)} mm. Sahaa 22×95-laudasta ${c.levels * 2} sivulautaa ${c.mm(c.D)} mm, ${c.levels} takalautaa ${c.mm(c.backLen)} mm ja ${c.levels} etulautaa ${c.mm(c.frontLen)} mm. ` +
        `Ohjainlistoja 22×45 tulee 2 kpl ${c.mm(c.H)} mm. Kanteen sahaa ${c.lidCount} lautaa 22×${c.lidWidth} pituudeltaan ${c.mm(c.W)} mm ja 2 tukilistaa 22×45 pituudeltaan ${c.mm(c.D)} mm. ` +
        'Käytä ulkokäyttöön painekyllästettyä puuta.',
    },
    sides: {
      title: 'Kokoa sivuseinät',
      text: (c) =>
        `Ruuvaa kummallekin sivulle ${c.levels} sivulautaa kahteen pystyyn: pystyt laudan sisäpuolelle, laudan päät pystyjen ulkopuolella kohdakkain etu- ja takareunan kanssa. ` +
        `Jätä lautojen väliin ${c.gap} mm:n rako ilmankiertoa varten (käytä rimaa välikkeenä); alin lauta on maan tasalla. Esiporaa ja käytä 2 × 4,5×50 jokaiseen liitokseen.`,
    },
    back: {
      title: 'Liitä sivut takaseinällä',
      text: (c) =>
        `Nosta sivuseinät pystyyn ${c.mm(c.W)} mm:n päähän toisistaan ja ruuvaa takalaudat (${c.levels} kpl, ${c.mm(c.backLen)} mm) takapystyjen ulkopuolelle samoille korkeuksille kuin sivulaudat. ` +
        'Tarkista kulmat kulmaviivaimella ja pystyjen suoruus vesivaakaa käyttäen ennen kuin ruuvaat viimeiset laudat.',
    },
    guides: {
      title: 'Asenna ohjainlistat',
      text: (c) =>
        `Ruuvaa etupystyjen etupintaan 22×45-ohjainlistat (${c.mm(c.H)} mm), listan toinen reuna pystyn päällä ja toinen reuna pystyjen välistä noin 17 mm sisäänpäin. ` +
        `Listat peittävät etulautojen päät, joten laudat eivät pääse kaatumaan eteenpäin (${c.guideScrews} ruuvia yhteensä).`,
    },
    front: {
      title: 'Aseta etulaudat',
      text: (c) =>
        `Laske ${c.levels} etulautaa (${c.mm(c.frontLen)} mm) irrallaan etupystyjen väliin ohjainlistojen taakse alimmasta alkaen. ` +
        `Laudoissa on ${c.gap} mm:n raot kuten muillakin seinillä. Kun kompostia otetaan, nosta laudat yksitellen pois.`,
    },
    lid: {
      title: 'Tee kansi',
      text: (c) =>
        `Aseta ${c.lidCount} kannen lautaa poikittain seinien päälle tasaisin väliraoin (noin ${c.mm(Math.round(c.lidGap))} mm) ja ruuvaa niiden päälle kaksi tukilistaa pitkittäin 4×40-ruuveilla (2 ruuvia / risteys, ${c.lidScrews} kpl). ` +
        `Kokonaiskorkeus kansi mukaan lukien on ${c.mm(c.total)} mm. Kansi nostetaan tarvittaessa pois.`,
    },
    place: {
      title: 'Aseta paikalleen',
      text: (c) =>
        `Aseta laatikko (${c.mm(c.W)} × ${c.mm(c.D)} mm) tasaiselle, hyvin vettä läpäisevälle paikalle puoliksi varjoon, suoraan maan päälle ilman pohjaa, jotta madot ja mikrobit pääsevät sisään. ` +
        'Tasaa maa vesivaakaa käyttäen kaivamalla tai sepeliä lisäämällä. Aloita täyttö keittiöjätteen ja puutarhajätteen vuorottelevilla kerroksilla.',
    },
  },
};

const en: CompostBinTexts = {
  name: 'Compost bin',
  description:
    'A slatted compost bin: air flows through the gaps, the front boards lift out when you take compost and the lid keeps the rain off.',
  params: {
    width: 'Width',
    depth: 'Depth',
    height: 'Height',
    heightHelp: 'The wall height follows the slats (every 110 mm, 15 mm gaps): 645, 755, 865 … The lid adds 44 mm.',
  },
  parts: {
    post: 'Corner post',
    side: 'Side board',
    back: 'Back board',
    guide: 'Guide strip',
    front: 'Front board',
    lidBoard: 'Lid board',
    lidCleat: 'Lid cleat',
  },
  notes: {
    screw50: (c) => `Side and back boards to the posts through the board (${c.slatScrews} pcs) and guide strips to the posts (${c.guideScrews} pcs)`,
    screw40: (c) => `Lid cleats to the boards through the cleat (${c.lidScrews} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut 4 posts at ${c.mm(c.H)} mm. From 22×95, cut ${c.levels * 2} side boards at ${c.mm(c.D)} mm, ${c.levels} back boards at ${c.mm(c.backLen)} mm and ${c.levels} front boards at ${c.mm(c.frontLen)} mm. ` +
        `You also need 2 guide strips 22×45 at ${c.mm(c.H)} mm. For the lid, cut ${c.lidCount} boards 22×${c.lidWidth} at ${c.mm(c.W)} mm and 2 cleats 22×45 at ${c.mm(c.D)} mm. ` +
        'Use pressure-treated wood outdoors.',
    },
    sides: {
      title: 'Assemble the side walls',
      text: (c) =>
        `Screw ${c.levels} side boards on each side to two posts: the posts go on the inside of the board and the board ends line up with the front and back edges. ` +
        `Leave a ${c.gap} mm gap between the boards for airflow (use a strip as a spacer); the lowest board sits at ground level. Pre-drill and use 2 × 4.5×50 in each joint.`,
    },
    back: {
      title: 'Join the sides with the back wall',
      text: (c) =>
        `Stand the side walls up ${c.mm(c.W)} mm apart and screw the back boards (${c.levels} pcs, ${c.mm(c.backLen)} mm) to the outside of the rear posts at the same heights as the side boards. ` +
        'Check the corners with a try square and the uprights with a spirit level before fitting the last boards.',
    },
    guides: {
      title: 'Fit the guide strips',
      text: (c) =>
        `Screw a 22×45 guide strip (${c.mm(c.H)} mm) to the front face of each front post, one edge over the post and the other edge about 17 mm into the opening. ` +
        `The strips cover the ends of the front boards so they cannot fall forward (${c.guideScrews} screws in total).`,
    },
    front: {
      title: 'Insert the front boards',
      text: (c) =>
        `Drop the ${c.levels} front boards (${c.mm(c.frontLen)} mm) in loose between the front posts behind the guide strips, starting from the bottom. ` +
        `They have the same ${c.gap} mm gaps as the other walls. Lift them out one by one when you take compost.`,
    },
    lid: {
      title: 'Make the lid',
      text: (c) =>
        `Lay ${c.lidCount} lid boards across the walls with even gaps (about ${c.mm(Math.round(c.lidGap))} mm) and screw two cleats lengthways on top with 4×40 screws (2 per crossing, ${c.lidScrews} pcs). ` +
        `Overall height including the lid is ${c.mm(c.total)} mm. Lift the lid off when needed.`,
    },
    place: {
      title: 'Put it in place',
      text: (c) =>
        `Set the bin (${c.mm(c.W)} × ${c.mm(c.D)} mm) on level, well-draining ground in half shade, straight on the soil with no bottom so worms and microbes can get in. ` +
        'Level it with a spirit level by digging or adding gravel. Start filling with alternating layers of kitchen and garden waste.',
    },
  },
};

export const COMPOST_BIN_TEXTS: Record<Lang, CompostBinTexts> = { fi, en };
