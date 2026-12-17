import type { Lang } from '../i18n/lang';

// Työkalulaatikon tekstit kielittäin. Laskenta on toolbox.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface ToolboxTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  H: number;
  D: number;
  /** Päätylautojen väli eli pohjan, sivulautojen ja kantopuun pituus. */
  inner: number;
  /** Sivulaudan leveys (22×leveys). */
  sideW: number;
  /** Sivulautojen yläreuna lattiasta. */
  sideTop: number;
  /** Käsille jäävä aukko sivulautojen ja kantopuun välissä. */
  opening: number;
  /** Kantopuun alareuna lattiasta. */
  handleBottom: number;
  endScrews: number;
  handleScrews: number;
  bottomScrews: number;
}

type Text = (c: ToolboxTextCtx) => string;

export interface ToolboxTexts {
  name: string;
  description: string;
  params: { length: string; height: string; heightHelp: string };
  parts: { end: string; bottom: string; side: string; handle: string };
  notes: { screw50: Text; screw80: Text; screw40: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    base: { title: string; text: Text };
    sides: { title: string; text: Text };
    handle: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: ToolboxTexts = {
  name: 'Työkalulaatikko',
  description:
    'Perinteinen puinen työkalulaatikko: korkeat päätylaudat, pohja, yksi leveä sivulauta kummallakin sivulla ja kantopuu päätyjen välissä. Pituus ja korkeus säädettävissä.',
  params: {
    length: 'Pituus',
    height: 'Korkeus',
    heightHelp: 'Kokonaiskorkeus kantopuun yläpintaan asti. Sivulauta valitaan niin leveäksi, että kantopuun alle jää käsille vähintään 100 mm:n aukko.',
  },
  parts: { end: 'Päätylauta', bottom: 'Pohja', side: 'Sivulauta', handle: 'Kantopuu' },
  notes: {
    screw50: (c) => `Sivulaudat ja pohja päätylautoihin: 2 / pää (${c.endScrews} kpl)`,
    screw80: (c) => `Kantopuu päätylautojen läpi: 2 / pää (${c.handleScrews} kpl)`,
    screw40: (c) => `Pohja sivulautoihin pohjan läpi (${c.bottomScrews} kpl)`,
    glue: 'Liimaa liitokset ruuvauksen lisäksi: laatikko kestää kantamisen paremmin',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 22×195-laudasta 2 päätylautaa ${c.mm(c.H)} mm ja pohja ${c.mm(c.inner)} mm. Sahaa 22×${c.sideW}-laudasta 2 sivulautaa ${c.mm(c.inner)} mm ja 42×42-puusta kantopuu ${c.mm(c.inner)} mm. ` +
        'Merkitse katkaisut kulmaviivaimella: suorat päät pitävät laatikon suorassa.',
    },
    mark: {
      title: 'Merkitse päätylaudat',
      text: (c) =>
        `Merkitse päätylautoihin sisäpuolelle pohjan yläpinta (22 mm lattiasta), sivulautojen yläreuna ${c.mm(c.sideTop)} mm:n korkeudelle ja kantopuun alareuna ${c.mm(c.handleBottom)} mm:n korkeudelle. ` +
        `Käsille jää ${c.mm(c.opening)} mm:n aukko sivulautojen ja kantopuun väliin. Pyöristä halutessasi päätylautojen yläkulmat ennen kokoamista.`,
    },
    base: {
      title: 'Kokoa pohja ja päädyt',
      text: (c) =>
        `Aseta pohja pystyyn kyljelleen ja ruuvaa päätylaudat sen päihin: päätylaudan alareuna on pohjan alapinnan tasalla ja reunat ${c.mm(c.D)} mm:n leveyden mukaan tasan. ` +
        `Käytä 2 × 4,5×50 jokaiseen liitokseen esiporattuna ja liimaa. Tarkista kulmaviivaimella, että päädyt ovat suorassa pohjaan nähden.`,
    },
    sides: {
      title: 'Asenna sivulaudat',
      text: (c) =>
        `Aseta kummallekin pitkälle sivulle yksi sivulauta pohjan päälle päätylautojen väliin, ulkoreuna pohjan reunan tasalla. ` +
        `Ruuvaa jokainen lauta päätylautoihin 2 × 4,5×50 kummastakin päästä esiporattuna ja liimaa liitospinnat. Ruuvaa lisäksi pohjan alta 4×40-ruuveilla sivulautojen alareunaan (${c.bottomScrews} kpl yhteensä).`,
    },
    handle: {
      title: 'Asenna kantopuu',
      text: (c) =>
        `Aseta kantopuu päätylautojen väliin ylös, alareuna ${c.mm(c.handleBottom)} mm:n korkeudelle. Esiporaa päätylaudan läpi kantopuun päätyyn ja ruuvaa 2 × 5×80 kumpaankin päähän (${c.handleScrews} kpl). ` +
        `Aukko käden alla on ${c.mm(c.opening)} mm. Liimaa liitos, jotta kantopuu kestää kuormitetun laatikon nostamisen.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja kantopuun pinta (karkeus 80 → 120) pyöreäksi, jotta se on mukava käteen. Käsittele laatikko puuöljyllä tai maalaa se. ' +
        'Anna liiman kuivua vähintään vuorokausi ennen kuin kuormitat laatikkoa.',
    },
  },
};

const en: ToolboxTexts = {
  name: 'Toolbox',
  description:
    'A traditional wooden toolbox: tall end boards, a bottom, one wide side board on each side and a carrying handle between the ends. Length and height adjustable.',
  params: {
    length: 'Length',
    height: 'Height',
    heightHelp: 'Overall height up to the top of the handle. The side boards are as wide as still leaves at least 100 mm of hand opening under the handle.',
  },
  parts: { end: 'End board', bottom: 'Bottom', side: 'Side board', handle: 'Carrying handle' },
  notes: {
    screw50: (c) => `Side boards and bottom to the end boards: 2 per end (${c.endScrews} pcs)`,
    screw80: (c) => `Handle through the end boards: 2 per end (${c.handleScrews} pcs)`,
    screw40: (c) => `Bottom to the side boards through the bottom (${c.bottomScrews} pcs)`,
    glue: 'Glue the joints in addition to screwing: the box survives carrying better',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 22×195, cut 2 end boards at ${c.mm(c.H)} mm and a bottom at ${c.mm(c.inner)} mm. From 22×${c.sideW}, cut 2 side boards at ${c.mm(c.inner)} mm, and from 42×42, a handle at ${c.mm(c.inner)} mm. ` +
        'Mark every crosscut with a try square: square ends keep the box square.',
    },
    mark: {
      title: 'Mark the end boards',
      text: (c) =>
        `On the inside of the end boards mark the top of the bottom (22 mm from the floor), the top edge of the side boards at ${c.mm(c.sideTop)} mm and the lower edge of the handle at ${c.mm(c.handleBottom)} mm. ` +
        `This leaves a ${c.mm(c.opening)} mm opening for the hand between the side boards and the handle. Round the top corners of the end boards before assembly if you like.`,
    },
    base: {
      title: 'Assemble the bottom and ends',
      text: (c) =>
        `Stand the bottom on its edge and screw the end boards to its ends: the lower edge of each end board flush with the underside of the bottom and the edges flush across the ${c.mm(c.D)} mm width. ` +
        `Use 2 × 4.5×50 in each joint, pre-drilled, and glue. Check with a try square that the ends are square to the bottom.`,
    },
    sides: {
      title: 'Fit the side boards',
      text: (c) =>
        `Set one side board on each long side on top of the bottom between the end boards, with its outer face flush with the edge of the bottom. ` +
        `Screw each board to the end boards with 2 × 4.5×50 at each end, pre-drilled, and glue the joint faces. Also screw up through the bottom into the lower edge of the side boards with 4×40 screws (${c.bottomScrews} in total).`,
    },
    handle: {
      title: 'Fit the carrying handle',
      text: (c) =>
        `Place the handle between the end boards at the top, with the lower edge at ${c.mm(c.handleBottom)} mm. Pre-drill through the end board into the end of the handle and screw 2 × 5×80 at each end (${c.handleScrews} pcs). ` +
        `The opening under the hand is ${c.mm(c.opening)} mm. Glue the joint so the handle can take a loaded box being lifted.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and round the handle (80 → 120 grit) so it is comfortable in the hand. Treat the box with wood oil or paint it. ' +
        'Let the glue cure for at least a day before loading the box.',
    },
  },
};

export const TOOLBOX_TEXTS: Record<Lang, ToolboxTexts> = { fi, en };
