import type { Lang } from '../i18n/lang';

// Lasten tuolin tekstit kielittäin. Laskenta on kidsChair.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface KidsChairTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  /** Istuinkorkeus. */
  H: number;
  W: number;
  /** Istuimen syvyys. */
  D: number;
  frontLen: number;
  backLen: number;
  /** Sivuvyön pituus. */
  sideLen: number;
  /** Etu- ja takavyön, selkänojalautojen ja takimmaisen istuinlaudan pituus. */
  innerW: number;
  /** Kokonaiskorkeus. */
  total: number;
  frameScrews: number;
  seatScrews: number;
}

type Text = (c: KidsChairTextCtx) => string;

export interface KidsChairTexts {
  name: string;
  description: string;
  params: { seatHeight: string; seatHeightHelp: string; width: string };
  parts: { frontLeg: string; backLeg: string; sideApron: string; crossApron: string; seat: string; seatRear: string; backRail: string };
  notes: { frame: Text; seat: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    sides: { title: string; text: Text };
    join: { title: string; text: Text };
    seat: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: KidsChairTexts = {
  name: 'Lasten tuoli',
  description: 'Pieni tuoli lapselle: tukeva jalkarunko, lautaistuin ja matala selkänoja. Istuinkorkeus ja leveys säädettävissä.',
  params: {
    seatHeight: 'Istuinkorkeus',
    seatHeightHelp: 'Sopiva istuinkorkeus on suunnilleen lapsen polvitaipeen korkeus: noin 250 mm 2-vuotiaalle ja 350 mm kouluikäiselle.',
    width: 'Leveys',
  },
  parts: {
    frontLeg: 'Etujalka',
    backLeg: 'Takajalka (selkänojan tolppa)',
    sideApron: 'Sivuvyö',
    crossApron: 'Etu- ja takavyö',
    seat: 'Istuinlauta',
    seatRear: 'Takimmainen istuinlauta',
    backRail: 'Selkänojalauta',
  },
  notes: {
    frame: (c) => `Vyöt ja selkänojalaudat jalkoihin jalan läpi: 2 / liitos (${c.frameScrews} kpl)`,
    seat: (c) => `Istuinlaudat vöihin: 4 / lauta (${c.seatScrews} kpl)`,
    glue: 'Liimaa vyö- ja selkänojaliitokset ruuvauksen lisäksi',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 42×42-puusta kaksi etujalkaa ${c.mm(c.frontLen)} mm ja kaksi takajalkaa ${c.mm(c.backLen)} mm. Sahaa 22×70-laudasta kaksi sivuvyötä ${c.mm(c.sideLen)} mm sekä neljä ${c.mm(c.innerW)} mm:n kappaletta (etu- ja takavyö ja selkänojalaudat). ` +
        `Sahaa 22×95-laudasta kaksi istuinlautaa ${c.mm(c.W)} mm ja yksi ${c.mm(c.innerW)} mm. Pyöristä kaikki näkyvät kulmat ja särmät heti sahauksen jälkeen: lapsen tuolissa ei saa olla teräviä kulmia.`,
    },
    sides: {
      title: 'Kokoa sivut',
      text: (c) =>
        `Liimaa ja ruuvaa sivuvyö etu- ja takajalan väliin jalkojen ulkopinnan keskelle, yläreuna ${c.mm(c.H - 22)} mm:n korkeudelle. Takajalan yläpää nousee ${c.mm(c.total - c.H)} mm istuimen yläpinnan yli. ` +
        'Esiporaa ja käytä 2 × 5×80 jokaiseen liitokseen, jotta puu ei halkea. Tee kaksi samanlaista sivua (peilikuvat).',
    },
    join: {
      title: 'Liitä sivut toisiinsa',
      text: (c) =>
        `Nosta sivut pystyyn ${c.mm(c.W)} mm:n etäisyydelle toisistaan ja kiinnitä etu- ja takavyö (${c.mm(c.innerW)} mm) liimalla ja ruuveilla. Ruuvaa selkänojalaudat takajalkojen väliin: alempi suoraan istuimen korkeudelle, ylempi sen yläpuolelle. ` +
        'Mittaa lävistäjät: kun ne ovat yhtä pitkät, tuoli on suorakulmainen. Tarkista, että tuoli seisoo tasaisella lattialla heiluttamatta.',
    },
    seat: {
      title: 'Kiinnitä istuin',
      text: (c) =>
        `Asenna istuinlaudat etureunasta alkaen tiiviisti vierekkäin vöiden päälle, 4 ruuvia (4,5×50) per lauta; syvyydeksi tulee ${c.mm(c.D)} mm. Lyhyempi takimmainen lauta (${c.mm(c.innerW)} mm) mahtuu takajalkojen väliin. ` +
        'Upota ruuvinkannat pinnan alle, jotta ne eivät raavi.',
    },
    finish: {
      title: 'Hio ja viimeistele',
      text: () =>
        'Hio kaikki pinnat, pyöristä kulmat ja särmät vähintään 3–5 mm:n säteelle ja hio pinnat, joihin lapsi koskee, aivan sileiksi. ' +
        'Käytä lapsille turvallisia, myrkyttömiä pintakäsittelyaineita: vesiohenteista lasten leluille hyväksyttyä (EN 71-3) lakkaa tai maalia, tai luonnonöljyä. Anna kuivua tuulettuvassa tilassa ennen käyttöä.',
    },
  },
};

const en: KidsChairTexts = {
  name: "Kids' chair",
  description: 'A small chair for a child: sturdy leg frame, board seat and a low backrest. Seat height and width adjustable.',
  params: {
    seatHeight: 'Seat height',
    seatHeightHelp: "A good seat height is about the height of the child's knee crease: roughly 250 mm for a 2-year-old and 350 mm for a school-age child.",
    width: 'Width',
  },
  parts: {
    frontLeg: 'Front leg',
    backLeg: 'Back leg (backrest post)',
    sideApron: 'Side apron',
    crossApron: 'Front and back apron',
    seat: 'Seat board',
    seatRear: 'Rear seat board',
    backRail: 'Backrest rail',
  },
  notes: {
    frame: (c) => `Aprons and backrest rails to the legs through the leg: 2 per joint (${c.frameScrews} pcs)`,
    seat: (c) => `Seat boards to the aprons: 4 per board (${c.seatScrews} pcs)`,
    glue: 'Glue the apron and backrest joints as well as screwing them',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 42×42, cut two front legs at ${c.mm(c.frontLen)} mm and two back legs at ${c.mm(c.backLen)} mm. From 22×70, cut two side aprons at ${c.mm(c.sideLen)} mm and four pieces at ${c.mm(c.innerW)} mm (front and back apron and backrest rails). ` +
        `From 22×95, cut two seat boards at ${c.mm(c.W)} mm and one at ${c.mm(c.innerW)} mm. Round off all visible corners and edges right after cutting: a child's chair must have no sharp corners.`,
    },
    sides: {
      title: 'Assemble the sides',
      text: (c) =>
        `Glue and screw a side apron between a front and a back leg, in the middle of the outer faces of the legs, with the top edge at ${c.mm(c.H - 22)} mm. The top of the back leg rises ${c.mm(c.total - c.H)} mm above the seat. ` +
        'Pre-drill and use 2 × 5×80 in each joint so the wood does not split. Make two matching sides (mirror images).',
    },
    join: {
      title: 'Join the sides',
      text: (c) =>
        `Stand the sides up ${c.mm(c.W)} mm apart and fix the front and back aprons (${c.mm(c.innerW)} mm) with glue and screws. Screw the backrest rails between the back legs: the lower one directly at seat level, the upper one above it. ` +
        'Measure the diagonals: when they match, the chair is square. Check that the chair stands on a flat floor without rocking.',
    },
    seat: {
      title: 'Fit the seat',
      text: (c) =>
        `Lay the seat boards on the aprons from the front edge, tight against each other, 4 screws (4.5×50) per board; the seat depth becomes ${c.mm(c.D)} mm. The shorter rear board (${c.mm(c.innerW)} mm) fits between the back legs. ` +
        'Countersink the screw heads so they cannot scratch.',
    },
    finish: {
      title: 'Sand and finish',
      text: () =>
        'Sand all surfaces, round corners and edges to a radius of at least 3–5 mm and sand every surface the child touches perfectly smooth. ' +
        'Use child-safe, non-toxic finishes: a water-based varnish or paint approved for toys (EN 71-3), or a natural oil. Let it dry in a ventilated room before use.',
    },
  },
};

export const KIDS_CHAIR_TEXTS: Record<Lang, KidsChairTexts> = { fi, en };
