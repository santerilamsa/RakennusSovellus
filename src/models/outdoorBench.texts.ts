import type { Lang } from '../i18n/lang';

// Ulkopenkin tekstit kielittäin. Laskenta on outdoorBench.ts:ssä.

export interface OutdoorBenchTextCtx {
  mm: (v: number) => string;
  L: number;
  H: number;
  D: number;
  gap: number;
  back: boolean;
  bearerLen: number;
  railLen: number;
  rearLegLen: number;
  railY: number;
  legSize: number;
  crossScrews: number;
  screws80: number;
  backScrews: number;
  backHeight: number;
  depthTotal: number;
  height: number;
}

type Text = (c: OutdoorBenchTextCtx) => string;

export interface OutdoorBenchTexts {
  name: string;
  description: string;
  params: { length: string; seatHeight: string; depth: string; depthHelp: string; backrest: string; backrestHelp: string };
  parts: { seatSlat: string; bearer: string; frontLeg: string; rearLeg: string; lowerRail: string; backSlat: string };
  notes: { screw120: Text; screw80: Text; screw50: Text };
  steps: Record<'cut' | 'frames' | 'rails' | 'seat' | 'back' | 'finish', { title: string; text: Text }>;
}

const fi: OutdoorBenchTexts = {
  name: 'Ulkopenkki',
  description:
    'Tukeva ulkopenkki: raollinen istuin paksuista laudoista, 48×48-jalat ja valinnainen selkänoja. Pituus, istuinkorkeus ja syvyys säädettävissä.',
  params: {
    length: 'Pituus',
    seatHeight: 'Istuinkorkeus',
    depth: 'Istuinsyvyys',
    depthHelp: 'Istuimessa on aina neljä 98 mm:n lautaa; syvyys määrää lautojen välisen raon (6–26 mm), jonka kautta vesi valuu pois.',
    backrest: 'Selkänoja (0 = ei, 1 = on)',
    backrestHelp: 'Selkänoja on kaksi lautaa takajalkojen takapinnassa. Ilman sitä penkki on matala ja kevyt.',
  },
  parts: {
    seatSlat: 'Istuinlauta',
    bearer: 'Päätykannatin',
    frontLeg: 'Etujalka',
    rearLeg: 'Takajalka',
    lowerRail: 'Alaorsi',
    backSlat: 'Selkälauta',
  },
  notes: {
    screw120: (c) => `Istuinlaudat kannattimiin ylhäältä: 2 / risteys (${c.crossScrews} kpl), ruostumaton tai kuumasinkitty`,
    screw80: (c) => `Jalat kannattimiin (3 / jalka) ja alaorret jalkoihin (2 / pää): ${c.screws80} kpl, ruostumaton tai kuumasinkitty`,
    screw50: (c) => `Selkälaudat takajalkoihin: 2 / pää (${c.backScrews} kpl), ruostumaton tai kuumasinkitty`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×98-puusta 4 istuinlautaa ${c.mm(c.L)} mm ja 2 päätykannatinta ${c.mm(c.bearerLen)} mm. Sahaa 48×48-puusta 2 etujalkaa ${c.mm(c.H)} mm, 2 takajalkaa ${c.mm(c.rearLegLen)} mm ja 2 alaorsia ${c.mm(c.railLen)} mm. ` +
        (c.back ? `Sahaa 28×95-laudasta 2 selkälautaa ${c.mm(c.L)} mm. ` : '') +
        'Käytä painekyllästettyä puuta ja sivele sahatut päät kyllästysaineella. Käytä vain ruostumattomia tai kuumasinkittyjä ruuveja.',
    },
    frames: {
      title: 'Kokoa päätyrungot',
      text: (c) =>
        `Aseta päätykannatin pystyyn (98 mm:n sivu ylös ja alas). Ruuvaa kannattimen ulkopintaan etu- ja takajalka kannattimen päihin niin, että jalat jäävät istuinalueen ulkopuolelle ja yltävät istuinlautojen alapintaan asti (istuimen yläpinta ${c.mm(c.H)} mm lattiasta). ` +
        'Käytä 3 × 5×80 jokaiseen jalkaan, esiporaa ja tarkista kulmaviivaimella, että jalat ovat suorassa kannattimeen nähden.',
    },
    rails: {
      title: 'Yhdistä päädyt alaorsilla',
      text: (c) =>
        `Ruuvaa kaksi alaorsea (${c.mm(c.railLen)} mm) päätyrunkojen jalkojen väliin ${c.mm(c.railY)} mm:n korkeudelle lattiasta: 2 × 5×80 jokaiseen päähän jalan läpi. ` +
        'Mittaa diagonaalit ja varmista vesivaalla, että runko on suorassa ja vakaa. Jalkojen alle laatat tai sorapohja, jotta puu ei ime maakosteutta.',
    },
    seat: {
      title: 'Asenna istuinlaudat',
      text: (c) =>
        `Aseta neljä istuinlautaa kannattimien päälle, jalkojen väliin ja päät jalkojen ulkopintojen tasalle. Jätä lautojen väliin ${c.mm(Math.round(c.gap * 10) / 10)} mm rako, jotta vesi valuu pois. ` +
        'Ruuvaa ylhäältä 2 × 6×120 jokaiseen kannattimen risteykseen. Upota ruuvinkannat, jotta ne eivät kerää vettä.',
    },
    back: {
      title: 'Asenna selkänoja',
      text: (c) =>
        `Ruuvaa kaksi selkälautaa takajalkojen takapintaan: alalauta ${c.mm(100)} mm istuimen yläpinnan yläpuolelle ja ylälauta takajalkojen yläpäähän (selkänoja ${c.mm(c.backHeight)} mm). ` +
        'Käytä 2 × 4,5×50 jokaiseen päähän ruostumattomia ruuveja.',
    },
    finish: {
      title: 'Viimeistele ja pintakäsittele',
      text: () =>
        'Hio terävät reunat ja päät. Käsittele koko penkki ulkokäyttöön tarkoitetulla puunsuoja-aineella, öljyllä tai maalilla ja anna kuivua. ' +
        'Käsittele päätypinnat ja ruuvinreiät erityisen huolellisesti. Tarkista, ettei istuimelle jää seisomaan vettä, ja öljyä penkki uudelleen kerran vuodessa.',
    },
  },
};

const en: OutdoorBenchTexts = {
  name: 'Outdoor bench',
  description:
    'Sturdy outdoor bench: slatted seat of thick boards, 48×48 legs and an optional backrest. Length, seat height and depth are adjustable.',
  params: {
    length: 'Length',
    seatHeight: 'Seat height',
    depth: 'Seat depth',
    depthHelp: 'The seat always has four 98 mm boards; the depth sets the gap between them (6–26 mm), which lets rainwater run off.',
    backrest: 'Backrest (0 = no, 1 = yes)',
    backrestHelp: 'The backrest is two boards on the back of the rear legs. Without it the bench is low and light.',
  },
  parts: {
    seatSlat: 'Seat slat',
    bearer: 'End bearer',
    frontLeg: 'Front leg',
    rearLeg: 'Rear leg',
    lowerRail: 'Lower rail',
    backSlat: 'Back slat',
  },
  notes: {
    screw120: (c) => `Seat slats to bearers from above: 2 per crossing (${c.crossScrews} pcs), stainless or hot-dip galvanized`,
    screw80: (c) => `Legs to bearers (3 per leg) and lower rails to legs (2 per end): ${c.screws80} pcs, stainless or hot-dip galvanized`,
    screw50: (c) => `Back slats to rear legs: 2 per end (${c.backScrews} pcs), stainless or hot-dip galvanized`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `Cut 4 seat slats ${c.mm(c.L)} mm and 2 end bearers ${c.mm(c.bearerLen)} mm from 48×98. Cut 2 front legs ${c.mm(c.H)} mm, 2 rear legs ${c.mm(c.rearLegLen)} mm and 2 lower rails ${c.mm(c.railLen)} mm from 48×48. ` +
        (c.back ? `Cut 2 back slats ${c.mm(c.L)} mm from 28×95. ` : '') +
        'Use pressure-treated wood and brush preservative on the cut ends. Use only stainless or hot-dip galvanized screws.',
    },
    frames: {
      title: 'Build the end frames',
      text: (c) =>
        `Stand the end bearer on edge (98 mm side up and down). Screw a front and a rear leg to the outside face of the bearer at its ends so the legs stay outside the seat area and reach the underside of the seat boards, ${c.mm(c.H)} mm from the floor to the seat top. ` +
        'Use 3 × 5×80 per leg, pre-drill and check with a square that the legs are at right angles to the bearer.',
    },
    rails: {
      title: 'Join the ends with lower rails',
      text: (c) =>
        `Screw the two lower rails (${c.mm(c.railLen)} mm) between the legs of the end frames, ${c.mm(c.railY)} mm above the floor: 2 × 5×80 at each end through the leg. ` +
        'Measure the diagonals and check with a level that the frame is square and stable. Stand the legs on paving slabs or gravel so the wood does not soak up ground moisture.',
    },
    seat: {
      title: 'Fit the seat slats',
      text: (c) =>
        `Lay the four seat slats on the bearers between the legs with the ends flush with the outer faces of the legs. Leave a ${c.mm(Math.round(c.gap * 10) / 10)} mm gap between the slats so water drains away. ` +
        'Screw down with 2 × 6×120 at each bearer crossing. Countersink the screw heads so they do not hold water.',
    },
    back: {
      title: 'Fit the backrest',
      text: (c) =>
        `Screw two back slats to the back faces of the rear legs: the lower one ${c.mm(100)} mm above the seat top and the upper one flush with the top of the rear legs (backrest ${c.mm(c.backHeight)} mm). ` +
        'Use 2 × 4.5×50 stainless screws at each end.',
    },
    finish: {
      title: 'Finish and treat the surface',
      text: () =>
        'Sand the sharp edges and ends. Treat the whole bench with an exterior wood preservative, oil or paint and let it dry. ' +
        'Pay special attention to end grain and screw holes. Check that no water stands on the seat, and re-oil the bench once a year.',
    },
  },
};

export const OUTDOOR_BENCH_TEXTS: Record<Lang, OutdoorBenchTexts> = { fi, en };
