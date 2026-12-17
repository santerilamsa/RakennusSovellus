import type { Lang } from '../i18n/lang';

// Porrasmaisen kukkatelineen tekstit kielittäin. Laskenta on plantStand.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface PlantStandTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  D: number;
  H: number;
  tiers: number;
  /** Tasojen korkeusero. */
  rise: number;
  /** Tasojen syvyysväli. */
  pitch: number;
  /** Hyllylautojen yläpinnat lattiasta, alimmasta ylimpään. */
  topHeights: number[];
  /** Pystyjen pituudet alimmasta ylimpään. */
  postLengths: number[];
  /** Sivukiskon pituus. */
  railLen: number;
  screws: number;
  shelfScrews: number;
  railScrews: number;
}

type Text = (c: PlantStandTextCtx) => string;

export interface PlantStandTexts {
  name: string;
  description: string;
  params: { width: string; tiers: string; rise: string; riseHelp: string };
  parts: { post: string; shelf: string; rail: string };
  notes: { screw: Text };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    sides: { title: string; text: Text };
    shelves: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const list = (c: PlantStandTextCtx, values: number[]) => values.map((v) => c.mm(v)).join(', ');

const fi: PlantStandTexts = {
  name: 'Porrasmainen kukkateline',
  description: 'Porrastettu kukkateline: jokainen taso on edellistä korkeammalla, joten kaikki ruukut näkyvät ja saavat valoa.',
  params: {
    width: 'Leveys',
    tiers: 'Tasojen määrä',
    rise: 'Tasojen korkeusero',
    riseHelp: 'Korkeusero kahden tason välillä. Telineen kokonaiskorkeus on tasojen määrä × korkeusero.',
  },
  parts: { post: 'Pysty', shelf: 'Hyllylauta', rail: 'Sivukisko' },
  notes: {
    screw: (c) => `Hyllylaudat ja sivukiskot pystyihin laudan läpi: 2 / liitos (${c.shelfScrews} + ${c.railScrews} = ${c.screws} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta ${c.tiers} paria pystyjä pituuksiin ${list(c, c.postLengths)} mm. Sahaa 22×145-laudasta ${c.tiers} hyllylautaa ${c.mm(c.W)} mm ja 22×70-laudasta 2 sivukiskoa ${c.mm(c.railLen)} mm. ` +
        'Käytä ulkokäyttöön painekyllästettyä tai maalattua puuta ja merkitse katkaisut kulmaviivaimella.',
    },
    mark: {
      title: 'Merkitse tasot',
      text: (c) =>
        `Hyllylautojen yläpinnat tulevat korkeuksille ${list(c, c.topHeights)} mm lattiasta, alin edessä. Tasojen väli syvyyssuunnassa on ${c.pitch} mm (lauta 145 mm + 5 mm rako). ` +
        `Merkitse sivukiskon alareuna 80 mm:n korkeudelle pystyihin. Telineen syvyys on ${c.mm(c.D)} mm.`,
    },
    sides: {
      title: 'Kokoa sivut',
      text: (c) =>
        `Aseta kummankin sivun ${c.tiers} pystyä oikeaan järjestykseen ${c.pitch} mm:n välein ja ruuvaa sivukisko niiden ulkopintaan, alareuna 80 mm lattiasta. ` +
        'Esiporaa ja käytä 2 × 4,5×50 jokaiseen pystyyn. Tarkista kulmaviivaimella, että pystyt ovat kiskoon nähden suorassa.',
    },
    shelves: {
      title: 'Asenna hyllylaudat',
      text: (c) =>
        `Nosta sivut pystyyn ${c.mm(c.W - 44)} mm:n päähän toisistaan (kiskojen sisäpinnat) ja aseta hyllylaudat pystyjen päälle yläpintoineen korkeuksille ${list(c, c.topHeights)} mm. ` +
        `Ruuvaa jokainen lauta pystyihin laudan läpi 2 × 4,5×50 / pysty (${c.shelfScrews} kpl yhteensä). Laudan päät tulevat sivukiskojen ulkopinnan tasalle.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja kierrä laudan kulmat pyöreiksi, ettei ruukku tartu niihin. Käsittele teline puuöljyllä tai ulkomaalilla ja anna kuivua. ' +
        'Aseta teline tasaiselle alustalle ja nosta ruukut paikoilleen raskaimmat alimmalle tasolle.',
    },
  },
};

const en: PlantStandTexts = {
  name: 'Stepped plant stand',
  description: 'A stepped plant stand: each tier is higher than the one in front of it, so all the pots show and get light.',
  params: {
    width: 'Width',
    tiers: 'Number of tiers',
    rise: 'Height between tiers',
    riseHelp: 'Height difference between two tiers. The overall height of the stand is the number of tiers × the rise.',
  },
  parts: { post: 'Post', shelf: 'Shelf board', rail: 'Side rail' },
  notes: {
    screw: (c) => `Shelf boards and side rails to the posts through the board: 2 per joint (${c.shelfScrews} + ${c.railScrews} = ${c.screws} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut ${c.tiers} pairs of posts at ${list(c, c.postLengths)} mm. From 22×145, cut ${c.tiers} shelf boards at ${c.mm(c.W)} mm, and from 22×70, 2 side rails at ${c.mm(c.railLen)} mm. ` +
        'Use pressure-treated or painted wood outdoors and mark each crosscut with a try square.',
    },
    mark: {
      title: 'Mark the tiers',
      text: (c) =>
        `The tops of the shelf boards come at ${list(c, c.topHeights)} mm from the floor, the lowest at the front. The tiers are ${c.pitch} mm apart in depth (145 mm board + 5 mm gap). ` +
        `Mark the lower edge of the side rail at 80 mm on the posts. The stand is ${c.mm(c.D)} mm deep.`,
    },
    sides: {
      title: 'Assemble the sides',
      text: (c) =>
        `Lay out the ${c.tiers} posts of each side in order ${c.pitch} mm apart and screw the side rail to their outer faces, lower edge 80 mm from the floor. ` +
        'Pre-drill and use 2 × 4.5×50 into each post. Check with a try square that the posts are square to the rail.',
    },
    shelves: {
      title: 'Fit the shelf boards',
      text: (c) =>
        `Stand the sides up ${c.mm(c.W - 44)} mm apart (inner faces of the rails) and lay the shelf boards on the posts with their tops at ${list(c, c.topHeights)} mm. ` +
        `Screw each board to the posts through the board, 2 × 4.5×50 per post (${c.shelfScrews} pcs in total). The board ends come flush with the outer faces of the side rails.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and round the corners of the boards so pots do not catch on them. Treat the stand with wood oil or exterior paint and let it dry. ' +
        'Set it on level ground and put the heaviest pots on the lowest tier.',
    },
  },
};

export const PLANT_STAND_TEXTS: Record<Lang, PlantStandTexts> = { fi, en };
