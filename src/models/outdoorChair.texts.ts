import type { Lang } from '../i18n/lang';

// Ulkotuolin tekstit kielittäin. Laskenta on outdoorChair.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (OutdoorChairTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface OutdoorChairTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  SW: number;
  SH: number;
  SD: number;
  BH: number;
  width: number;
  depth: number;
  height: number;
  /** Jalkojen pituus (lattiasta käsinojan alapintaan). */
  legH: number;
  /** Istuinkehyksen sivupuun ja alatuen pituus. */
  railLen: number;
  /** Poikkipuiden pituus (istuinleveys − 2 × 48). */
  innerLen: number;
  /** Selkänojan pystypuun ja selkälaudan pituus. */
  uprightLen: number;
  armLen: number;
  armAboveSeat: number;
  armOverhang: number;
  /** Käsinojan ylitys jalan ulkopinnasta. */
  armOutside: number;
  /** Istuinkehyksen yläpinta lattiasta. */
  frameTop: number;
  frameBelowSeat: number;
  /** Takapoikkipuun takapinta kehyksen takapäästä. */
  rearCrossFromBack: number;
  stretcherY: number;
  stretcherTop: number;
  /** Selkänojan alapoikkipuun alapinta istuimen yläpinnasta. */
  lowerRailAbove: number;
  /** Yläpoikkipuun alapinta pystypuun yläpäästä. */
  upperRailFromTop: number;
  seatSlats: number;
  seatGap: number;
  backSlats: number;
  backGap: number;
  crossScrews: number;
  screws80: number;
  uprightScrews: number;
  armScrews: number;
  screws50: number;
  /** Istuinkehyksen lävistäjä (sivupuiden ulkopinnat × kehyksen syvyys ilman käsinojan ylitystä). */
  diagonal: number;
}

type Text = (c: OutdoorChairTextCtx) => string;

export interface OutdoorChairTexts {
  name: string;
  description: string;
  params: {
    seatWidth: string;
    seatWidthHelp: string;
    seatHeight: string;
    seatHeightHelp: string;
    seatDepth: string;
    seatDepthHelp: string;
    backHeight: string;
    backHeightHelp: string;
  };
  parts: {
    seatRail: string;
    seatCross: string;
    frontLeg: string;
    rearLeg: string;
    stretcher: string;
    backUpright: string;
    backRail: string;
    backSlat: string;
    seatSlat: string;
    armrest: string;
  };
  notes: { screw120: Text; screw80: Text; screw50: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    seatFrame: { title: string; text: Text };
    backFrame: { title: string; text: Text };
    legs: { title: string; text: Text };
    mountBack: { title: string; text: Text };
    seatSlats: { title: string; text: Text };
    backSlats: { title: string; text: Text };
    armrests: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: OutdoorChairTexts = {
  name: 'Ulkotuoli',
  description:
    'Leveä ja matala rentoutumistuoli terassille: tukeva 48×98-runko, rimoitettu istuin ja selkä sekä leveät käsinojat mukille.',
  params: {
    seatWidth: 'Istuinleveys',
    seatWidthHelp: 'Jalkojen sisäpintojen väli = istuinrimojen pituus. Käsinojat tulevat tämän ulkopuolelle.',
    seatHeight: 'Istuinkorkeus',
    seatHeightHelp: 'Istuimen yläpinta lattiasta. Matala istuin on rento, korkeampi helpompi nousta.',
    seatDepth: 'Istuinsyvyys',
    seatDepthHelp: 'Istuimen etureunasta selkälautojen etupintaan.',
    backHeight: 'Selkänojan korkeus',
    backHeightHelp: 'Selkänojan yläreuna istuimen yläpinnasta.',
  },
  parts: {
    seatRail: 'Istuinkehyksen sivupuu',
    seatCross: 'Istuinkehyksen poikkipuu',
    frontLeg: 'Etujalka',
    rearLeg: 'Takajalka',
    stretcher: 'Alatuki',
    backUpright: 'Selkänojan pystypuu',
    backRail: 'Selkänojan poikkipuu',
    backSlat: 'Selkälauta',
    seatSlat: 'Istuinrima',
    armrest: 'Käsinoja',
  },
  notes: {
    screw120: (c) =>
      `Istuinkehyksen ja selkänojan poikkipuut: 2 / pää sivupuun tai pystypuun läpi (${c.crossScrews} kpl). Ruostumaton tai kuumasinkitty`,
    screw80: (c) =>
      `Sivupuut ja alatuet jalkoihin, takajalat pystypuihin (${c.uprightScrews} kpl) ja käsinojat jalkoihin (${c.armScrews} kpl). Ruostumaton tai kuumasinkitty`,
    screw50: (c) =>
      `Istuinrimat ja selkälaudat: 2 ruuvia jokaiseen kiinnityskohtaan (${c.screws50} kpl). Ruostumaton tai kuumasinkitty terassiruuvi`,
    glue: 'Kehysliitokset (D3 kestää ulkona, kun puu ei seiso vedessä)',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×98-puusta: 2 istuinkehyksen sivupuuta ja 2 alatukea ${c.mm(c.railLen)} mm, 4 poikkipuuta ${c.mm(c.innerLen)} mm ` +
        `(2 istuimeen, 2 selkänojaan), 2 etujalkaa ja 2 takajalkaa ${c.mm(c.legH)} mm sekä 2 selkänojan pystypuuta ${c.mm(c.uprightLen)} mm. ` +
        `Sahaa 28×95-laudasta ${c.seatSlats} istuinrimaa ${c.mm(c.SW)} mm, 22×95-laudasta ${c.backSlats} selkälautaa ${c.mm(c.uprightLen)} mm ` +
        `ja 22×145-laudasta 2 käsinojaa ${c.mm(c.armLen)} mm. Merkitse katkaisut kulmaviivaimella. ` +
        'Ulkokäyttöön valitse kestopuu (painekyllästetty, AB-luokka; jos jalat seisovat nurmella tai maassa, A-luokka) ' +
        'tai höylätty mänty/kuusi, joka käsitellään ulkopuuöljyllä tai kuultavalla puusuojalla. Sivele kestopuun sahatut päät kyllästeellä.',
    },
    seatFrame: {
      title: 'Kokoa istuinkehys',
      text: (c) =>
        `Aseta istuinkehyksen sivupuut syrjälleen ${c.mm(c.SW)} mm:n päähän toisistaan (ulkopinnasta ulkopintaan). ` +
        `Etupoikkipuu tulee etupäähän tasan sivupuiden päiden kanssa, takapoikkipuun takapinta ${c.mm(c.rearCrossFromBack)} mm sivupuiden takapäästä. ` +
        `Poikkipuiden yläsyrjät ovat sivupuiden yläsyrjän tasalla. Esiporaa ja ruuvaa kumpaankin päähän 2 × 6×120 sivupuun läpi, liima liitoksiin. ` +
        `Tarkista, että lävistäjät ovat yhtä pitkät, n. ${c.mm(c.diagonal)} mm. Jalat peittävät etupoikkipuun ruuvinkannat myöhemmin.`,
    },
    backFrame: {
      title: 'Kokoa selkänojan kehys',
      text: (c) =>
        `Aseta selkänojan pystypuut lappeelleen ${c.mm(c.SW)} mm:n päähän toisistaan (ulkopinnasta ulkopintaan). ` +
        `Yläpoikkipuun yläsyrjä tulee pystypuiden yläpään tasalle (alapinta ${c.mm(c.upperRailFromTop)} mm yläpäästä) ja ` +
        `alapoikkipuun alapinta ${c.mm(c.lowerRailAbove + c.frameBelowSeat)} mm pystypuiden alapäästä. ` +
        'Poikkipuut ovat 48 mm syvyyssuunnassa ja niiden etupinta on pystypuiden etupinnan tasalla, jotta selkälaudat saadaan tasaisesti päälle. ' +
        'Ruuvaa 2 × 6×120 pystypuun läpi jokaiseen päähän, liima liitoksiin.',
    },
    legs: {
      title: 'Kiinnitä jalat ja alatuet',
      text: (c) =>
        `Nosta istuinkehys pukeille niin, että sen yläpinta on ${c.mm(c.frameTop)} mm lattiasta. Aseta etujalat (${c.mm(c.legH)} mm) ` +
        'sivupuiden ulkopuolelle etupäähän ja takajalat takapäähän, jalan etu- tai takapinta tasan kehyksen pään kanssa. ' +
        'Ruuvaa kehyksen sisäpuolelta 2 × 5×80 sivupuun läpi jokaiseen jalkaan. ' +
        `Kiinnitä alatuet jalkojen sisäpintaan niin, että alatuen alapinta on ${c.mm(c.stretcherY)} mm ja yläpinta ${c.mm(c.stretcherTop)} mm lattiasta: ` +
        '2 × 5×80 alatuen läpi jokaiseen jalkaan. Tarkista vesivaa\'alla, että kehys on vaakasuorassa ja jalat pystyssä.',
    },
    mountBack: {
      title: 'Kiinnitä selkänoja',
      text: (c) =>
        'Nosta selkänojan kehys istuinkehyksen sivupuiden päälle takapäähän niin, että pystypuut ovat takajalkojen sisäpintaa vasten ' +
        `ja pystypuiden takapinta on takajalkojen takapinnan tasalla. Ruuvaa ulkopuolelta takajalan läpi 3 × 5×80 jokaiseen pystypuuhun (${c.uprightScrews} kpl). ` +
        'Selkänoja on tässä ohjeessa pystysuora, jotta mitat ja 3D-kuva vastaavat toisiaan. Jos haluat rennomman asennon, ' +
        'käytä selkätyynyä: selkänojan kallistaminen muuttaisi pystypuiden, takajalkojen ja selkälautojen mittoja, eivätkä ne silloin vastaa tätä sahauslistaa.',
    },
    seatSlats: {
      title: 'Ruuvaa istuinrimat',
      text: (c) =>
        `Ruuvaa ensimmäinen 28×95-istuinrima etureunaan tasan jalkojen etupinnan kanssa ja jatka taaksepäin ${c.mm(c.seatGap)} mm:n välein. ` +
        `Rimoja on ${c.seatSlats}, ja takimmainen tulee selkänojan kehystä vasten takapoikkipuun päälle. Rimojen päät ovat jalkojen välissä ` +
        'sivupuiden päällä. Esiporaa ja ruuvaa jokaiseen päähän 2 × 4,5×50. Käytä väliin rimapaloja: tasaiset raot päästävät sadeveden läpi.',
    },
    backSlats: {
      title: 'Ruuvaa selkälaudat',
      text: (c) =>
        `Ruuvaa ${c.backSlats} selkälautaa (${c.mm(c.uprightLen)} mm) pystyyn poikkipuiden etupintaan ${c.mm(c.backGap)} mm:n välein: ` +
        'reunimmaiset tasan pystypuiden ulkopinnan kanssa, alapää takapoikkipuun päällä istuinkehyksen yläpinnassa. ' +
        'Esiporaa ja ruuvaa 2 × 4,5×50 jokaiseen poikkipuuhun (4 / lauta). Pyöristä selkälautojen yläkulmat halutessasi.',
    },
    armrests: {
      title: 'Kiinnitä käsinojat',
      text: (c) =>
        `Aseta 22×145-käsinoja (${c.mm(c.armLen)} mm) jalkojen päälle sisäsyrjä selkänojan pystypuuta vasten ja takapää takajalan takapinnan tasalle. ` +
        `Käsinoja ulottuu ${c.mm(c.armOverhang)} mm jalkojen etupinnan eteen ja ${c.mm(c.armOutside)} mm jalkojen ulkopinnan ulkopuolelle. ` +
        `Yläpinta on ${c.mm(c.armAboveSeat)} mm istuimen yläpuolella. Esiporaa ja ruuvaa 2 × 5×80 käsinojan läpi kumpaankin jalkaan (${c.armScrews} kpl), ` +
        'ja ruuvaa halutessasi lisäksi pystypuun läpi vinosti käsinojan syrjään. Pyöristä etukulmat.',
    },
    finish: {
      title: 'Pintakäsittely ulkokäyttöön',
      text: () =>
        'Hio reunat ja kulmat pyöreiksi (karkeus 80 → 120), erityisesti käsinojat ja istuimen etureuna. ' +
        'Käsittele tuoli ulkopuuöljyllä tai kuultavalla puusuojalla, myös rimojen ja jalkojen päät, jotka imevät kosteutta helpoimmin. ' +
        'Anna kestopuun kuivua ennen käsittelyä. Kaikki ruuvit ovat ruostumattomia (A2/A4) tai kuumasinkittyjä, etteivät ne ruostu ' +
        'tai värjää puuta. Tarkista tuolin vakaus tasaisella alustalla ja nosta tuoli talveksi katon alle; uusi öljykäsittely joka kevät.',
    },
  },
};

const en: OutdoorChairTexts = {
  name: 'Outdoor chair',
  description:
    'A wide, low lounge chair for the deck: a sturdy 48×98 frame, slatted seat and back and wide armrests for a mug.',
  params: {
    seatWidth: 'Seat width',
    seatWidthHelp: 'Distance between the inside faces of the legs = length of the seat slats. The armrests sit outside this.',
    seatHeight: 'Seat height',
    seatHeightHelp: 'Top of the seat from the floor. A low seat is relaxed, a higher one is easier to get up from.',
    seatDepth: 'Seat depth',
    seatDepthHelp: 'From the front edge of the seat to the front face of the back boards.',
    backHeight: 'Backrest height',
    backHeightHelp: 'Top of the backrest above the seat surface.',
  },
  parts: {
    seatRail: 'Seat frame side rail',
    seatCross: 'Seat frame cross rail',
    frontLeg: 'Front leg',
    rearLeg: 'Rear leg',
    stretcher: 'Lower stretcher',
    backUpright: 'Backrest upright',
    backRail: 'Backrest cross rail',
    backSlat: 'Back board',
    seatSlat: 'Seat slat',
    armrest: 'Armrest',
  },
  notes: {
    screw120: (c) =>
      `Seat frame and backrest cross rails: 2 per end through the side rail or upright (${c.crossScrews} pcs). Stainless or hot-dip galvanized`,
    screw80: (c) =>
      `Side rails and stretchers to the legs, rear legs to the uprights (${c.uprightScrews} pcs) and armrests to the legs (${c.armScrews} pcs). Stainless or hot-dip galvanized`,
    screw50: (c) =>
      `Seat slats and back boards: 2 screws at every fixing point (${c.screws50} pcs). Stainless or hot-dip galvanized deck screws`,
    glue: 'Frame joints (D3 withstands outdoor use as long as the wood does not stand in water)',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×98, cut 2 seat frame side rails and 2 lower stretchers at ${c.mm(c.railLen)} mm, 4 cross rails at ${c.mm(c.innerLen)} mm ` +
        `(2 for the seat, 2 for the backrest), 2 front legs and 2 rear legs at ${c.mm(c.legH)} mm and 2 backrest uprights at ${c.mm(c.uprightLen)} mm. ` +
        `From 28×95, cut ${c.seatSlats} seat slats at ${c.mm(c.SW)} mm, from 22×95, ${c.backSlats} back boards at ${c.mm(c.uprightLen)} mm ` +
        `and from 22×145, 2 armrests at ${c.mm(c.armLen)} mm. Mark every crosscut with a try square. ` +
        'For outdoor use, choose pressure-treated timber (use class for above-ground use; ground-contact class if the legs stand on grass or soil) ' +
        'or planed pine/spruce finished with exterior wood oil or a semi-transparent wood stain. Brush preservative on the cut ends of treated timber.',
    },
    seatFrame: {
      title: 'Assemble the seat frame',
      text: (c) =>
        `Stand the seat frame side rails on edge ${c.mm(c.SW)} mm apart (outside face to outside face). ` +
        `The front cross rail goes at the front, flush with the ends of the side rails; the back face of the rear cross rail is ${c.mm(c.rearCrossFromBack)} mm from the back ends of the side rails. ` +
        `The top edges of the cross rails are flush with the top edges of the side rails. Pre-drill and drive 2 × 6×120 through the side rail into each end, with glue in the joints. ` +
        `Check that the diagonals are equal, about ${c.mm(c.diagonal)} mm. The legs will cover the screw heads of the front cross rail later.`,
    },
    backFrame: {
      title: 'Assemble the backrest frame',
      text: (c) =>
        `Lay the backrest uprights flat ${c.mm(c.SW)} mm apart (outside face to outside face). ` +
        `The top edge of the upper cross rail is flush with the top of the uprights (its underside ${c.mm(c.upperRailFromTop)} mm from the top), and ` +
        `the underside of the lower cross rail is ${c.mm(c.lowerRailAbove + c.frameBelowSeat)} mm from the bottom of the uprights. ` +
        'The cross rails are 48 mm deep and their front faces are flush with the front faces of the uprights, so the back boards sit flat on them. ' +
        'Drive 2 × 6×120 through the upright into each end, with glue in the joints.',
    },
    legs: {
      title: 'Attach the legs and stretchers',
      text: (c) =>
        `Raise the seat frame on trestles so its top is ${c.mm(c.frameTop)} mm above the floor. Place the front legs (${c.mm(c.legH)} mm) ` +
        'outside the side rails at the front and the rear legs at the back, with the front or back face of each leg flush with the end of the frame. ' +
        'From inside the frame, drive 2 × 5×80 through the side rail into each leg. ' +
        `Fasten the stretchers to the inside faces of the legs with their underside ${c.mm(c.stretcherY)} mm and top ${c.mm(c.stretcherTop)} mm above the floor: ` +
        '2 × 5×80 through the stretcher into each leg. Check with a spirit level that the frame is level and the legs are plumb.',
    },
    mountBack: {
      title: 'Attach the backrest',
      text: (c) =>
        'Set the backrest frame on top of the seat frame side rails at the back so that the uprights are against the inside faces of the rear legs ' +
        `and the back faces of the uprights are flush with the back faces of the rear legs. From outside, drive 3 × 5×80 through the rear leg into each upright (${c.uprightScrews} pcs). ` +
        'The backrest is vertical in this plan so that the dimensions and the 3D view match. For a more relaxed position, ' +
        'use a back cushion: tilting the backrest would change the lengths of the uprights, rear legs and back boards, and they would no longer match this cut list.',
    },
    seatSlats: {
      title: 'Screw on the seat slats',
      text: (c) =>
        `Screw the first 28×95 seat slat at the front, flush with the front faces of the legs, and continue backwards with ${c.mm(c.seatGap)} mm gaps. ` +
        `There are ${c.seatSlats} slats, and the last one sits against the backrest frame on top of the rear cross rail. The slat ends sit between the legs ` +
        'on top of the side rails. Pre-drill and drive 2 × 4.5×50 into each end. Use spacer blocks: even gaps let rain water drain through.',
    },
    backSlats: {
      title: 'Screw on the back boards',
      text: (c) =>
        `Screw ${c.backSlats} back boards (${c.mm(c.uprightLen)} mm) upright to the front faces of the cross rails with ${c.mm(c.backGap)} mm gaps: ` +
        'the outermost ones flush with the outside faces of the uprights, the bottom ends resting on the rear cross rail at the top of the seat frame. ' +
        'Pre-drill and drive 2 × 4.5×50 into each cross rail (4 per board). Round the top corners of the boards if you like.',
    },
    armrests: {
      title: 'Attach the armrests',
      text: (c) =>
        `Place the 22×145 armrest (${c.mm(c.armLen)} mm) on top of the legs with its inner edge against the backrest upright and its back end flush with the back of the rear leg. ` +
        `The armrest reaches ${c.mm(c.armOverhang)} mm past the front of the legs and ${c.mm(c.armOutside)} mm beyond their outside faces. ` +
        `Its top is ${c.mm(c.armAboveSeat)} mm above the seat. Pre-drill and drive 2 × 5×80 through the armrest into each leg (${c.armScrews} pcs), ` +
        'and optionally toe-screw through the upright into the edge of the armrest. Round the front corners.',
    },
    finish: {
      title: 'Outdoor finish',
      text: () =>
        'Sand the edges and corners round (80 → 120 grit), especially the armrests and the front edge of the seat. ' +
        'Treat the chair with exterior wood oil or a semi-transparent wood stain, including the ends of the slats and legs, which soak up moisture most easily. ' +
        'Let pressure-treated timber dry before finishing. All screws are stainless (A2/A4) or hot-dip galvanized so they do not rust ' +
        'or stain the wood. Check that the chair is stable on a level surface, store it under a roof for the winter and re-oil it every spring.',
    },
  },
};

export const OUTDOOR_CHAIR_TEXTS: Record<Lang, OutdoorChairTexts> = { fi, en };
