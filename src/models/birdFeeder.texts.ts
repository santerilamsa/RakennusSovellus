import type { Lang } from '../i18n/lang';

// Lintulaudan tekstit kielittäin. Laskenta on birdFeeder.ts:ssä.

export interface BirdFeederTextCtx {
  mm: (v: number) => string;
  W: number;
  D: number;
  H: number;
  boards: number;
  shortLen: number;
  roofPostH: number;
  height: number;
  screws40: number;
  screws50: number;
}

type Text = (c: BirdFeederTextCtx) => string;

export interface BirdFeederTexts {
  name: string;
  description: string;
  params: { width: string; depth: string; depthHelp: string; height: string; heightHelp: string };
  parts: {
    post: string; trayBoard: string; edgeLong: string; edgeShort: string; roofPost: string;
    roofA: string; roofB: string; roofRidge: string;
  };
  notes: { screw50: Text; screw40: Text };
  steps: Record<'cut' | 'tray' | 'strips' | 'roof' | 'finish', { title: string; text: Text }>;
}

const fi: BirdFeederTexts = {
  name: 'Lintulauta',
  description: 'Yksinkertainen lintulauta pylvään päällä: pohjalevy reunalistoilla ja pieni porrastettu katto. Leveys, syvyys ja korkeus säädettävissä.',
  params: {
    width: 'Leveys',
    depth: 'Syvyys',
    depthHelp: 'Pohjalevy tehdään 95 mm:n laudoista: 190 mm (2 lautaa) tai 285 mm (3 lautaa).',
    height: 'Korkeus (pylväs)',
    heightHelp: 'Pylvään pituus maasta pohjalevyn alapintaan. Osa pylväästä uppoaa maahan, joten sahaa tarvittaessa pidempi.',
  },
  parts: {
    post: 'Pylväs',
    trayBoard: 'Pohjalauta',
    edgeLong: 'Pitkä reunalista',
    edgeShort: 'Lyhyt reunalista',
    roofPost: 'Katon pysty',
    roofA: 'Katon alalauta',
    roofB: 'Katon keskilauta',
    roofRidge: 'Harjalauta',
  },
  notes: {
    screw50: (c) => `Pohjalaudat pylvääseen ja katon alalaudat pystyihin: ${c.screws50} kpl, ruostumaton tai kuumasinkitty`,
    screw40: (c) => `Reunalistat, katon pystyt ja katon laudat: ${c.screws40} kpl, ruostumaton tai kuumasinkitty`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta pylväs ${c.mm(c.H)} mm ja 22×95-laudasta ${c.boards} pohjalautaa ${c.mm(c.W)} mm sekä 2 katon alalautaa ${c.mm(c.W)} mm. ` +
        `Sahaa 22×45-listasta 2 pitkää reunalistaa ${c.mm(c.W)} mm, 2 lyhyttä ${c.mm(c.shortLen)} mm ja harjalauta ${c.mm(c.W)} mm. ` +
        `Sahaa 22×70-laudasta 2 keskilautaa ${c.mm(c.W)} mm ja 42×42-puusta 4 pystyä ${c.mm(c.roofPostH)} mm. ` +
        'Käytä painekyllästettyä puuta ja sivele sahatut päät kyllästysaineella.',
    },
    tray: {
      title: 'Tee pohjalevy',
      text: (c) =>
        `Ruuvaa ${c.boards} pohjalautaa vierekkäin pylvään yläpään päälle (pohjalevyn syvyys ${c.mm(c.D)} mm), 2 × 4,5×50 jokaiseen lautaan. ` +
        'Käytä ruostumattomia tai kuumasinkittyjä ruuveja. Poraa laudoihin 4–5 mm:n vedenpoistoreiät, ettei sadevesi jää seisomaan.',
    },
    strips: {
      title: 'Kiinnitä reunalistat',
      text: (c) =>
        `Ruuvaa reunalistat pohjalevyn reunoille alta ylöspäin 4×40-ruuveilla: pitkät listat etu- ja takareunaan (${c.mm(c.W)} mm) ja lyhyet sivuille (${c.mm(c.shortLen)} mm). ` +
        'Listat pitävät siemenet laudalla. Jätä listojen alle tai kulmiin pieni rako tai porattu reikä, josta vesi pääsee valumaan pois.',
    },
    roof: {
      title: 'Rakenna katto',
      text: (c) =>
        `Ruuvaa neljä 42×42-pystyä pohjalevyn päälle pitkien reunalistojen viereen ja kiinnitä niiden päälle kaksi alalautaa. Ruuvaa alalautojen päälle keskilaudat ja harjalauta. ` +
        'Katto on porrastettu, koska 3D-kuvan osat ovat vain suorakulmaisia: valmiissa lintulaudassa laudat voi myös viistää tai kallistaa kaksilappaiseksi. ' +
        `Katon yläpinta on noin ${c.mm(c.height)} mm lattiasta.`,
    },
    finish: {
      title: 'Pintakäsittele ja pystytä',
      text: () =>
        'Hio terävät reunat ja käsittele puu ulkokäyttöön sopivalla, myrkyttömällä puunsuoja-aineella tai öljyllä; anna kuivua ennen käyttöä. ' +
        'Upota pylvään alapää maahan noin 400 mm tai kiinnitä se pylväskenkään, tarkista pystysuoruus vesivaakaa käyttäen ja puhdista lauta säännöllisesti.',
    },
  },
};

const en: BirdFeederTexts = {
  name: 'Bird feeder',
  description: 'A simple bird feeder on a post: a board tray with edge strips and a small stepped roof. Width, depth and height are adjustable.',
  params: {
    width: 'Width',
    depth: 'Depth',
    depthHelp: 'The tray is made of 95 mm boards: 190 mm (2 boards) or 285 mm (3 boards).',
    height: 'Height (post)',
    heightHelp: 'Post length from the ground to the underside of the tray. Part of the post goes into the ground, so cut a longer one if needed.',
  },
  parts: {
    post: 'Post',
    trayBoard: 'Tray board',
    edgeLong: 'Long edge strip',
    edgeShort: 'Short edge strip',
    roofPost: 'Roof post',
    roofA: 'Roof lower board',
    roofB: 'Roof middle board',
    roofRidge: 'Ridge board',
  },
  notes: {
    screw50: (c) => `Tray boards to the post and lower roof boards to the roof posts: ${c.screws50} pcs, stainless or hot-dip galvanized`,
    screw40: (c) => `Edge strips, roof posts and roof boards: ${c.screws40} pcs, stainless or hot-dip galvanized`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `Cut a post ${c.mm(c.H)} mm from 48×48, ${c.boards} tray boards ${c.mm(c.W)} mm and 2 lower roof boards ${c.mm(c.W)} mm from 22×95. ` +
        `Cut 2 long edge strips ${c.mm(c.W)} mm, 2 short ones ${c.mm(c.shortLen)} mm and a ridge board ${c.mm(c.W)} mm from 22×45. ` +
        `Cut 2 middle boards ${c.mm(c.W)} mm from 22×70 and 4 roof posts ${c.mm(c.roofPostH)} mm from 42×42. ` +
        'Use pressure-treated wood and brush preservative on the cut ends.',
    },
    tray: {
      title: 'Make the tray',
      text: (c) =>
        `Screw the ${c.boards} tray boards side by side on top of the post (tray depth ${c.mm(c.D)} mm), 2 × 4.5×50 per board. ` +
        'Use stainless or hot-dip galvanized screws. Drill 4–5 mm drain holes in the boards so rainwater does not stand.',
    },
    strips: {
      title: 'Fit the edge strips',
      text: (c) =>
        `Screw the edge strips to the edges of the tray from below with 4×40 screws: the long strips at the front and back (${c.mm(c.W)} mm) and the short ones at the sides (${c.mm(c.shortLen)} mm). ` +
        'The strips keep the seed on the tray. Leave a small gap or a drilled hole at the corners or under the strips so water can drain away.',
    },
    roof: {
      title: 'Build the roof',
      text: (c) =>
        `Screw four 42×42 roof posts onto the tray next to the long edge strips and fix the two lower boards on top of them. Screw the middle boards and the ridge board on top. ` +
        'The roof is stepped because parts in the 3D view are only rectangular boxes: when you build it you may also bevel or tilt the boards into a true gable roof. ' +
        `The top of the roof is about ${c.mm(c.height)} mm above the ground.`,
    },
    finish: {
      title: 'Treat the surface and set up',
      text: () =>
        'Sand the sharp edges and treat the wood with a non-toxic exterior wood preservative or oil; let it dry before use. ' +
        'Sink the bottom of the post about 400 mm into the ground or fix it in a post anchor, check it is plumb with a level and clean the tray regularly.',
    },
  },
};

export const BIRD_FEEDER_TEXTS: Record<Lang, BirdFeederTexts> = { fi, en };
