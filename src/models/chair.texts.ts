import type { Lang } from '../i18n/lang';

// Perustuolin tekstit kielittäin. Laskenta on chair.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (ChairTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface ChairTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  D: number;
  /** Istuinkorkeus lattiasta istuimen yläpintaan. */
  Hs: number;
  /** Selkänojan korkeus istuimesta. */
  B: number;
  /** Kokonaiskorkeus = takajalkojen pituus. */
  H: number;
  leg: number;
  frontLegLen: number;
  /** Jalkaparien väli = etu- ja takarungon, takariman ja selkälautojen pituus. */
  crossLen: number;
  /** Etu- ja takajalan väli = sivurunkojen ja sivurimojen pituus. */
  sideLen: number;
  apronH: number;
  /** Runkojen ylä- ja alareuna lattiasta. */
  apronTop: number;
  apronBottom: number;
  sideStretcherBottom: number;
  sideStretcherTop: number;
  backStretcherBottom: number;
  backStretcherTop: number;
  backSlats: number;
  /** Selkälautojen alareunat lattiasta. */
  upperSlatBottom: number;
  lowerSlatBottom: number;
  lowerSlatTop: number;
  /** Täysleveiden 22×95-istuinlautojen määrä. */
  fullBoards: number;
  seatGap: number;
  rearWidth: number;
  rearProfile: string;
  rearRipped: boolean;
  rearPerEnd: number;
  screws80: number;
  seatScrews: number;
}

type Text = (c: ChairTextCtx) => string;

export interface ChairTexts {
  name: string;
  description: string;
  params: {
    seatHeight: string;
    seatWidth: string;
    seatDepth: string;
    backHeight: string;
    backHeightHelp: string;
  };
  parts: {
    backLeg: string;
    frontLeg: string;
    sideApron: string;
    crossApron: string;
    sideStretcher: string;
    backStretcher: string;
    backSlat: string;
    seatBoard: string;
    /** `rip` on halkaisuleveys valmiiksi muotoiltuna, jos lauta halkaistaan. */
    seatBoardRear: (rip?: string) => string;
  };
  notes: { screw80: Text; screw50: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    sides: { title: string; text: Text };
    frame: { title: string; text: Text };
    back: { title: string; text: Text };
    seat: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: ChairTexts = {
  name: 'Perustuoli',
  description:
    'Selkänojallinen puutuoli 42×42-jaloista ja 22 mm laudoista. Pelkät suorat sahaukset, liimatut ja ruuvatut liitokset.',
  params: {
    seatHeight: 'Istuinkorkeus',
    seatWidth: 'Istuimen leveys',
    seatDepth: 'Istuimen syvyys',
    backHeight: 'Selkänojan korkeus',
    backHeightHelp: 'Istuimen yläpinnasta selkänojan yläreunaan. Vähintään 340 mm: kaksi selkälautaa.',
  },
  parts: {
    backLeg: 'Takajalka',
    frontLeg: 'Etujalka',
    sideApron: 'Sivurunko',
    crossApron: 'Etu- ja takarunko',
    sideStretcher: 'Sivuvälirima',
    backStretcher: 'Takavälirima',
    backSlat: 'Selkälauta',
    seatBoard: 'Istuinlauta',
    seatBoardRear: (r) => (r ? `Istuimen takalauta (halkaistu ${r} mm leveäksi)` : 'Istuimen takalauta'),
  },
  notes: {
    screw80: (c) =>
      `Jalkojen läpi runkojen, välirimojen ja selkälautojen päihin: 2 / pää (${c.screws80} kpl)`,
    screw50: (c) =>
      `Istuinlaudat runkoon ja etujalkoihin: 2 / pää, etummainen lauta lisäksi 2 eturunkoon (${c.seatScrews} kpl)`,
    glue: 'Kaikki liitokset',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 42×42-rimasta 2 takajalkaa ${c.mm(c.H)} mm ja 2 etujalkaa ${c.mm(c.frontLegLen)} mm. ` +
        `Sahaa 22×95-laudasta 2 sivurunkoa ${c.mm(c.sideLen)} mm, etu- ja takarunko sekä ${c.backSlats} selkälauta${c.backSlats > 1 ? 'a' : ''} ` +
        `${c.mm(c.crossLen)} mm ja ${c.fullBoards} istuinlautaa ${c.mm(c.W)} mm. ` +
        `Sahaa 22×70-laudasta 2 sivuvälirimaa ${c.mm(c.sideLen)} mm ja takavälirima ${c.mm(c.crossLen)} mm. ` +
        `Sahaa istuimen takalauta ${c.mm(c.W)} mm ${c.rearProfile}-laudasta` +
        (c.rearRipped ? `, halkaise se ${c.mm(c.rearWidth)} mm leveäksi.` : '.') +
        ' Kaikki sahaukset ovat suoria: tarkista jokainen katkaisu kulmaviivaimella, jotta tuoli seisoo tukevasti.',
    },
    mark: {
      title: 'Merkitse jalat',
      text: (c) =>
        `Merkitse jokaiseen jalkaan lattiasta mitaten: runkojen alue ${c.mm(c.apronBottom)}–${c.mm(c.apronTop)} mm ` +
        `(etujalan yläpää = ${c.mm(c.apronTop)} mm) ja sivuvälirima ${c.mm(c.sideStretcherBottom)}–${c.mm(c.sideStretcherTop)} mm. ` +
        `Takajalkoihin lisäksi takavälirima ${c.mm(c.backStretcherBottom)}–${c.mm(c.backStretcherTop)} mm ja ylin selkälauta ` +
        `${c.mm(c.upperSlatBottom)}–${c.mm(c.H)} mm` +
        (c.backSlats > 1 ? ` sekä alempi selkälauta ${c.mm(c.lowerSlatBottom)}–${c.mm(c.lowerSlatTop)} mm` : '') +
        '. Ruuvit menevät jalan läpi osien päihin. Jotta kahteen suuntaan menevät ruuvit eivät osu toisiinsa, porrasta ne: ' +
        'etu- ja takarungon ruuvit 30 ja 60 mm, sivurungon ruuvit 45 ja 75 mm runkojen yläreunasta; välirimoissa ja selkälaudoissa ' +
        '20 mm kummastakin reunasta. Esiporaa reiät jalan läpi 5 mm terällä ja upota kannat.',
    },
    sides: {
      title: 'Kokoa sivukehykset',
      text: (c) =>
        `Aseta etu- ja takajalka lattialle ja niiden väliin sivurunko (${c.mm(c.sideLen)} mm) ja sivuvälirima merkkien kohdalle ` +
        'jalkojen ulkopinnan tasalle. Levitä liimaa osien päihin, purista puristimilla ja ruuvaa kumpikin pää kahdella 5×80-ruuvilla ' +
        'jalan läpi (ruuvi menee 38 mm osan päähän). Tarkista kulmaviivaimella, että jalat ovat suorassa. Tee toinen sivu peilikuvaksi.',
    },
    frame: {
      title: 'Yhdistä sivukehykset',
      text: (c) =>
        `Nosta sivukehykset pystyyn ja liimaa ja ruuvaa niiden väliin etu- ja takarunko (${c.mm(c.crossLen)} mm) jalkojen ` +
        `etu- ja takapinnan tasalle sekä takavälirima takajalkojen väliin ${c.mm(c.backStretcherBottom)} mm korkeudelle. ` +
        'Ruuvaa 2 × 5×80 jokaiseen päähän jalan läpi. Mittaa istuinkehyksen lävistäjät ennen kuin liima kuivuu: ' +
        'kun ne ovat yhtä pitkät, kehys on suorakulmainen. Tarkista, että tuoli seisoo tasaisella lattialla heilumatta.',
    },
    back: {
      title: 'Kiinnitä selkänoja',
      text: (c) =>
        (c.backSlats > 1
          ? `Aseta 2 selkälautaa (${c.mm(c.crossLen)} mm) takajalkojen väliin: ylin takajalkojen yläpään tasalle ja alempi ` +
            `${c.mm(c.lowerSlatBottom - c.Hs)} mm istuimen yläpinnan yläpuolelle. `
          : `Aseta selkälauta (${c.mm(c.crossLen)} mm) takajalkojen väliin takajalkojen yläpään tasalle. `) +
        'Laudat tulevat jalkojen etupinnan tasalle, jolloin selkä nojaa tasaiseen pintaan. Liimaa ja ruuvaa kumpikin pää ' +
        'kahdella 5×80-ruuvilla takajalan läpi.',
    },
    seat: {
      title: 'Asenna istuinlaudat',
      text: (c) =>
        `Asenna ${c.fullBoards} istuinlautaa (${c.mm(c.W)} mm) edestä alkaen: etummainen tasan jalkojen etupinnan kanssa, ` +
        `seuraavat ${c.seatGap} mm raoin (käytä välikappaleena esim. ruuvimeisseliä tai lastua). ` +
        `Takalauta (${c.mm(c.rearWidth)} mm leveä) tulee viimeisenä takajalkojen etupintaa vasten. Laudat ulottuvat sivurunkojen ` +
        'ulkopinnan tasalle. Esiporaa ja ruuvaa 4,5×50-ruuveilla kahdesti kummastakin päästä sivurunkoon tai etujalan päähän ' +
        `(takalaudassa ${c.rearPerEnd} / pää), etummainen lauta lisäksi 2 ruuvilla eturunkoon. Ruuvi menee 28 mm runkoon, eikä tule läpi.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio koko tuoli 120- ja 180-karkeuksilla. Pyöristä istuimen etureuna ja selkälautojen yläreunat sekä kaikki terävät ' +
        'särmät, jotta tuoli on mukava istua. Puhdista pöly ja käsittele öljyllä, vahalla tai lakalla. Liimaa jalkoihin huopatassut.',
    },
  },
};

const en: ChairTexts = {
  name: 'Basic chair',
  description:
    'A wooden chair with a backrest, built from 42×42 legs and 22 mm boards. Straight cuts only, glued and screwed joints.',
  params: {
    seatHeight: 'Seat height',
    seatWidth: 'Seat width',
    seatDepth: 'Seat depth',
    backHeight: 'Backrest height',
    backHeightHelp: 'From the top of the seat to the top of the backrest. 340 mm or more: two back slats.',
  },
  parts: {
    backLeg: 'Back leg',
    frontLeg: 'Front leg',
    sideApron: 'Side apron',
    crossApron: 'Front and back apron',
    sideStretcher: 'Side stretcher',
    backStretcher: 'Back stretcher',
    backSlat: 'Back slat',
    seatBoard: 'Seat board',
    seatBoardRear: (r) => (r ? `Rear seat board (ripped to ${r} mm wide)` : 'Rear seat board'),
  },
  notes: {
    screw80: (c) => `Through the legs into the ends of aprons, stretchers and back slats: 2 per end (${c.screws80} pcs)`,
    screw50: (c) =>
      `Seat boards to the aprons and front legs: 2 per end, plus 2 into the front apron for the front board (${c.seatScrews} pcs)`,
    glue: 'All joints',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 42×42 stock cut 2 back legs at ${c.mm(c.H)} mm and 2 front legs at ${c.mm(c.frontLegLen)} mm. ` +
        `From 22×95 board cut 2 side aprons at ${c.mm(c.sideLen)} mm, the front and back apron and ${c.backSlats} back slat${c.backSlats > 1 ? 's' : ''} ` +
        `at ${c.mm(c.crossLen)} mm, and ${c.fullBoards} seat boards at ${c.mm(c.W)} mm. ` +
        `From 22×70 board cut 2 side stretchers at ${c.mm(c.sideLen)} mm and the back stretcher at ${c.mm(c.crossLen)} mm. ` +
        `Cut the rear seat board at ${c.mm(c.W)} mm from ${c.rearProfile} board` +
        (c.rearRipped ? ` and rip it to ${c.mm(c.rearWidth)} mm wide.` : '.') +
        ' All cuts are straight: check every cut with a square so that the chair stands firmly.',
    },
    mark: {
      title: 'Mark the legs',
      text: (c) =>
        `Mark each leg measuring from the floor: the apron area ${c.mm(c.apronBottom)}–${c.mm(c.apronTop)} mm ` +
        `(top of the front leg = ${c.mm(c.apronTop)} mm) and the side stretcher ${c.mm(c.sideStretcherBottom)}–${c.mm(c.sideStretcherTop)} mm. ` +
        `On the back legs also mark the back stretcher ${c.mm(c.backStretcherBottom)}–${c.mm(c.backStretcherTop)} mm and the top back slat ` +
        `${c.mm(c.upperSlatBottom)}–${c.mm(c.H)} mm` +
        (c.backSlats > 1 ? `, plus the lower back slat ${c.mm(c.lowerSlatBottom)}–${c.mm(c.lowerSlatTop)} mm` : '') +
        '. The screws go through the leg into the ends of the parts. Stagger them so screws from two directions do not hit each other: ' +
        'front and back apron screws 30 and 60 mm, side apron screws 45 and 75 mm from the top edge of the aprons; in stretchers and back slats ' +
        '20 mm from each edge. Pre-drill through the leg with a 5 mm bit and countersink the heads.',
    },
    sides: {
      title: 'Assemble the side frames',
      text: (c) =>
        `Lay a front leg and a back leg on the floor and place the side apron (${c.mm(c.sideLen)} mm) and the side stretcher between them ` +
        'at the marks, flush with the outer faces of the legs. Glue the ends, clamp, and drive two 5×80 screws through the leg into each end ' +
        '(38 mm into the part). Check with a square that the legs are straight. Build the other side as a mirror image.',
    },
    frame: {
      title: 'Join the side frames',
      text: (c) =>
        `Stand the side frames up and glue and screw the front and back apron (${c.mm(c.crossLen)} mm) between them, flush with the ` +
        `front and back faces of the legs, and the back stretcher between the back legs at ${c.mm(c.backStretcherBottom)} mm. ` +
        'Drive 2 × 5×80 screws through the leg into each end. Measure the diagonals of the seat frame before the glue sets: ' +
        'when they are equal, the frame is square. Check that the chair stands on a flat floor without rocking.',
    },
    back: {
      title: 'Attach the backrest',
      text: (c) =>
        (c.backSlats > 1
          ? `Place 2 back slats (${c.mm(c.crossLen)} mm) between the back legs: the top one flush with the tops of the legs and the lower one ` +
            `${c.mm(c.lowerSlatBottom - c.Hs)} mm above the seat. `
          : `Place the back slat (${c.mm(c.crossLen)} mm) between the back legs, flush with the tops of the legs. `) +
        'The slats sit flush with the front faces of the legs so the back rests on a flat surface. Glue and drive two 5×80 screws ' +
        'through the back leg into each end.',
    },
    seat: {
      title: 'Install the seat boards',
      text: (c) =>
        `Install ${c.fullBoards} seat boards (${c.mm(c.W)} mm) starting from the front: the front one flush with the front faces of the legs, ` +
        `the next ones with ${c.seatGap} mm gaps (use e.g. a screwdriver shaft or a shim as a spacer). ` +
        `The rear board (${c.mm(c.rearWidth)} mm wide) goes last, against the front faces of the back legs. The boards reach flush with the ` +
        'outer faces of the side aprons. Pre-drill and drive 4.5×50 screws, two at each end, into the side apron or the top of the front leg ' +
        `(${c.rearPerEnd} per end in the rear board), plus 2 screws into the front apron for the front board. The screw goes 28 mm into the frame and does not come through.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand the whole chair with 120 and 180 grit. Round over the front edge of the seat, the top edges of the back slats and all sharp ' +
        'edges so the chair is comfortable. Remove the dust and finish with oil, wax or lacquer. Stick felt pads under the legs.',
    },
  },
};

export const CHAIR_TEXTS: Record<Lang, ChairTexts> = { fi, en };
