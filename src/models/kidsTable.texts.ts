import type { Lang } from '../i18n/lang';

// Lasten pöydän tekstit kielittäin. Laskenta on kidsTable.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface KidsTableTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  W: number;
  H: number;
  legLen: number;
  /** Pitkän vyön pituus. */
  longLen: number;
  /** Lyhyen vyön pituus. */
  shortLen: number;
  /** Tasolautoja. */
  boards: number;
  /** Tasolaudan profiili, esim. "22×145". */
  boardProfile: string;
  frameScrews: number;
  topScrews: number;
}

type Text = (c: KidsTableTextCtx) => string;

export interface KidsTableTexts {
  name: string;
  description: string;
  params: { length: string; width: string; height: string; heightHelp: string };
  parts: { leg: string; longApron: string; shortApron: string; top: string };
  notes: { frame: Text; top: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    ends: { title: string; text: Text };
    frame: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: KidsTableTexts = {
  name: 'Lasten pöytä',
  description: 'Matala pöytä askartelulle ja syömiselle: nelijalkarunko ja tasainen lautataso. Pituus, leveys ja korkeus säädettävissä.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Korkeus',
    heightHelp: 'Lasten mittakaavassa: noin 400 mm 2–3-vuotiaalle, 500 mm päiväkoti-ikäiselle ja 600 mm kouluikäiselle.',
  },
  parts: { leg: 'Jalka', longApron: 'Pitkä vyö', shortApron: 'Lyhyt vyö', top: 'Tasolauta' },
  notes: {
    frame: (c) => `Vyöt jalkoihin jalan läpi: 2 / liitos, 8 liitosta (${c.frameScrews} kpl)`,
    top: (c) => `Tasolaudat lyhyisiin vöihin: 4 / lauta, ${c.boards} lautaa (${c.topScrews} kpl)`,
    glue: 'Liimaa vyöliitokset ruuvauksen lisäksi',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 42×42-puusta neljä jalkaa ${c.mm(c.legLen)} mm. Sahaa 22×70-laudasta kaksi pitkää vyötä ${c.mm(c.longLen)} mm ja kaksi lyhyttä vyötä ${c.mm(c.shortLen)} mm. ` +
        `Sahaa ${c.boardProfile}-laudasta ${c.boards} tasolautaa ${c.mm(c.L)} mm; halkaise tarvittaessa uloin lauta niin, että laudat täyttävät ${c.mm(c.W)} mm:n leveyden. ` +
        'Pyöristä tason kulmat (säde vähintään 20 mm) ja kaikki särmät heti sahauksen jälkeen: lasten pöydässä ei saa olla teräviä kulmia.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Liimaa ja ruuvaa lyhyt vyö (${c.mm(c.shortLen)} mm) kahden jalan väliin jalkojen ulkopinnan keskelle, yläreuna jalkojen yläpäiden tasalle. ` +
        'Esiporaa ja käytä 2 × 5×80 jokaiseen liitokseen. Tee kaksi samanlaista päätyä.',
    },
    frame: {
      title: 'Liitä päädyt pitkillä vöillä',
      text: (c) =>
        `Nosta päädyt pystyyn ja kiinnitä pitkät vyöt (${c.mm(c.longLen)} mm) liimalla ja ruuveilla jalkojen väliin samaan korkeuteen. ` +
        'Mittaa lävistäjät: kun ne ovat yhtä pitkät, runko on suorakulmainen. Pyöritä runko jalkojensa päälle ja tarkista, ettei se heiluta.',
    },
    top: {
      title: 'Kiinnitä taso',
      text: (c) =>
        `Aseta tasolaudat vöiden päälle tiiviisti vierekkäin niin, että ne ylittävät jalat ${c.mm(20)} mm joka sivulla ja ruuvaa ne lyhyisiin vöihin (4 × 4,5×50 / lauta, yhteensä ${c.topScrews} kpl). ` +
        `Taso on ${c.mm(c.L)} × ${c.mm(c.W)} mm ja pöydän korkeus ${c.mm(c.H)} mm. Upota ruuvinkannat pinnan alle.`,
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat ja pyöristä kulmat ja särmät vähintään 3–5 mm:n säteelle, tason kulmat isommalle. ' +
        'Käytä lapsille turvallisia, myrkyttömiä pintakäsittelyaineita: vesiohenteista lasten leluille hyväksyttyä (EN 71-3) lakkaa tai maalia, tai luonnonöljyä. Anna kuivua tuulettuvassa tilassa ennen käyttöä.',
    },
  },
};

const en: KidsTableTexts = {
  name: "Kids' table",
  description: 'A low table for crafts and meals: four-legged frame and a flat board top. Length, width and height adjustable.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Height',
    heightHelp: 'Child-scale: about 400 mm for a 2–3-year-old, 500 mm for a preschooler and 600 mm for a school-age child.',
  },
  parts: { leg: 'Leg', longApron: 'Long apron', shortApron: 'Short apron', top: 'Top board' },
  notes: {
    frame: (c) => `Aprons to the legs through the leg: 2 per joint, 8 joints (${c.frameScrews} pcs)`,
    top: (c) => `Top boards to the short aprons: 4 per board, ${c.boards} boards (${c.topScrews} pcs)`,
    glue: 'Glue the apron joints as well as screwing them',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 42×42, cut four legs at ${c.mm(c.legLen)} mm. From 22×70, cut two long aprons at ${c.mm(c.longLen)} mm and two short aprons at ${c.mm(c.shortLen)} mm. ` +
        `From ${c.boardProfile} boards, cut ${c.boards} top boards at ${c.mm(c.L)} mm; rip the outermost board if needed so the boards fill the ${c.mm(c.W)} mm width. ` +
        'Round the corners of the top (radius at least 20 mm) and all edges right after cutting: a children\'s table must have no sharp corners.',
    },
    ends: {
      title: 'Assemble the ends',
      text: (c) =>
        `Glue and screw a short apron (${c.mm(c.shortLen)} mm) between two legs, in the middle of the outer faces of the legs, with the top edge flush with the tops of the legs. ` +
        'Pre-drill and use 2 × 5×80 in each joint. Make two matching ends.',
    },
    frame: {
      title: 'Join the ends with the long aprons',
      text: (c) =>
        `Stand the ends up and fix the long aprons (${c.mm(c.longLen)} mm) between the legs at the same height, with glue and screws. ` +
        'Measure the diagonals: when they match, the frame is square. Stand the frame on its legs and check that it does not rock.',
    },
    top: {
      title: 'Fit the top',
      text: (c) =>
        `Lay the top boards on the aprons tight against each other so that they overhang the legs by ${c.mm(20)} mm on every side, and screw them to the short aprons (4 × 4.5×50 per board, ${c.topScrews} in total). ` +
        `The top is ${c.mm(c.L)} × ${c.mm(c.W)} mm and the table is ${c.mm(c.H)} mm high. Countersink the screw heads.`,
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces and round corners and edges to a radius of at least 3–5 mm, and the corners of the top more. ' +
        'Use child-safe, non-toxic finishes: a water-based varnish or paint approved for toys (EN 71-3), or a natural oil. Let it dry in a ventilated room before use.',
    },
  },
};

export const KIDS_TABLE_TEXTS: Record<Lang, KidsTableTexts> = { fi, en };
