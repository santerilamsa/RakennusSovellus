import type { Lang } from '../i18n/lang';

// Seinäbaarin tekstit kielittäin. Laskenta on wallBar.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (WallBarTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface WallBarTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  H: number;
  D: number;
  /** Sivujen väli = vaakaosien pituus. */
  Wi: number;
  sideProfile: string;
  sideRipped: boolean;
  shelfProfile: string;
  shelfRipped: boolean;
  shelfDepth: number;
  /** Ylälaudan yläpinta sivujen yläpäästä. */
  topInset: number;
  /** Ylätakariman ylä- ja alareuna sivujen yläpäästä. */
  upperRailTop: number;
  upperRailBottom: number;
  railCenterFromTop: number;
  /** Pohjalaudan alapinta sivujen alapäästä. */
  shelfBottom: number;
  /** Alatakariman yläreuna sivujen alapäästä. */
  lowerRailTop: number;
  lipH: number;
  /** Reunalaudan korkeus hyllyn yläpinnasta. */
  lipAbove: number;
  /** Vapaa korkeus hyllyn ja ylälaudan välissä. */
  bottleSpace: number;
  diagonal: number;
  hasRack: boolean;
  glasses: number;
  requestedGlasses: number;
  maxGlasses: number;
  glassesLimited: boolean;
  slats: number;
  slatLen: number;
  gap: number;
  pitch: number;
  /** Sivulaudan sisäpinnasta reunimmaisen riman reunaan. */
  rackOffset: number;
  spacerH: number;
  edgeScrews: number;
  sideScrews: number;
  screws50: number;
  rackScrews: number;
  wallScrewInset: number;
}

type Text = (c: WallBarTextCtx) => string;
/** Osan nimi; `rip` on halkaisuleveys valmiiksi muotoiltuna, jos osa halkaistaan. */
type RipName = (rip?: string) => string;

export interface WallBarTexts {
  name: string;
  description: string;
  params: {
    width: string;
    height: string;
    depth: string;
    depthHelp: string;
    glasses: string;
    glassesHelp: string;
  };
  parts: {
    side: RipName;
    top: RipName;
    backRail: string;
    shelf: RipName;
    lip: string;
    glassSpacer: string;
    glassSlat: string;
  };
  notes: { screw45: Text; screw40: Text; screw80: string; wallPlug: string; glue: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    frame: { title: string; text: Text };
    shelf: { title: string; text: Text };
    rack: { title: string; text: Text };
    finish: { title: string; text: Text };
    mount: { title: string; text: Text };
  };
}

const fi: WallBarTexts = {
  name: 'Seinäbaari',
  description:
    'Seinään ripustettava pullohylly korkealla reunalaudalla ja sen alla viinilasiteline. Valinnaisena poltettu pinta.',
  params: {
    width: 'Leveys',
    height: 'Korkeus',
    depth: 'Syvyys',
    depthHelp: 'Sivulautojen leveys seinästä eteen. Sivut ja hylly halkaistaan tarvittaessa leveämmästä laudasta.',
    glasses: 'Lasipaikat',
    glassesHelp: 'Viinilasien paikat hyllyn alla. 0 = ei lasitelinettä.',
  },
  parts: {
    side: (r) => (r ? `Sivulauta (halkaistu ${r} mm leveäksi)` : 'Sivulauta'),
    top: (r) => (r ? `Ylälauta (halkaistu ${r} mm leveäksi)` : 'Ylälauta'),
    backRail: 'Takarima',
    shelf: (r) => (r ? `Pohjalauta (halkaistu ${r} mm leveäksi)` : 'Pohjalauta'),
    lip: 'Reunalauta',
    glassSpacer: 'Lasitelineen välirima',
    glassSlat: 'Lasitelineen rima',
  },
  notes: {
    screw45: (c) =>
      `Sivujen läpi vaakaosiin: 2 / pää (${c.sideScrews} kpl); ylälauta takarimaan, pohjalauta takarimaan ja reunalauta pohjalautaan: ${c.edgeScrews} kpl kukin`,
    screw40: (c) => `Lasiteline: 2 / välirima hyllyn läpi ja 2 / rima välirimaan (${c.rackScrews} kpl)`,
    screw80: 'Seinäkiinnitys ylätakariman läpi (tai seinämateriaalin mukainen ruuvi)',
    wallPlug: 'Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan',
    glue: 'Kaikki puuliitokset',
  },
  steps: {
    cut: {
      title: 'Sahaa ja halkaise osat',
      text: (c) =>
        `Sahaa ${c.sideProfile}-laudasta 2 sivulautaa ${c.mm(c.H)} mm ja ylälauta ${c.mm(c.Wi)} mm` +
        (c.sideRipped ? ` ja halkaise ne ${c.mm(c.D)} mm leveiksi` : '') +
        `. Sahaa ${c.shelfProfile}-laudasta pohjalauta ${c.mm(c.Wi)} mm` +
        (c.shelfRipped ? ` ja halkaise se ${c.mm(c.shelfDepth)} mm leveäksi` : '') +
        `. Sahaa 22×95-laudasta 2 takarimaa ${c.mm(c.Wi)} mm ja 22×120-laudasta reunalauta ${c.mm(c.Wi)} mm.` +
        (c.hasRack
          ? ` Lasitelineeseen: ${c.slats} rimaa 22×70 ja ${c.slats} välirimaa 22×45, kaikki ${c.mm(c.slatLen)} mm.`
          : '') +
        ' Merkitse katkaisut kulmaviivaimella: vaakaosien suorat päät pitävät rungon suorakulmaisena.',
    },
    mark: {
      title: 'Merkitse sivulaudat',
      text: (c) =>
        `Aseta sivulaudat vierekkäin peilikuviksi (takasyrjät vastakkain) ja merkitse sisäpintoihin: ylälaudan yläpinta ${c.mm(c.topInset)} mm ` +
        `yläpäästä, ylätakarima sen alle ${c.mm(c.upperRailTop)}–${c.mm(c.upperRailBottom)} mm yläpäästä takasyrjän tasalle. ` +
        (c.shelfBottom > 0
          ? `Pohjalaudan alapinta tulee ${c.mm(c.shelfBottom)} mm alapäästä, jotta lasiteline mahtuu sen alle. `
          : 'Pohjalaudan alapinta tulee tasan sivujen alapään kanssa. ') +
        `Alatakariman yläreuna on ${c.mm(c.lowerRailTop)} mm alapäästä. ` +
        'Merkitse ruuvikohdat jokaisen vaakaosan kohdalle sen keskilinjalle ja esiporaa ne sivulaudan läpi 3 mm terällä.',
    },
    frame: {
      title: 'Kokoa yläosa',
      text: (c) =>
        `Aseta ylälauta (${c.mm(c.Wi)} mm) ja ylätakarima sivulautojen väliin merkkien kohdalle niin, että takarima on ` +
        `ylälaudan alla ja takasyrjät ovat samassa tasossa (seinää vasten). Liimaa ja ruuvaa jokainen pää kahdella 4,5×50-ruuvilla ` +
        `sivulaudan läpi. Ruuvaa ylälauta takariman yläsyrjään ${c.edgeScrews} ruuvilla. Tarkista kulmaviivaimella, että sivut ovat suorassa.`,
    },
    shelf: {
      title: 'Asenna pullohylly',
      text: (c) =>
        `Ruuvaa pohjalauta (${c.mm(c.Wi)} × ${c.mm(c.shelfDepth)} mm) sivujen väliin merkin kohdalle takareuna sivujen takasyrjän tasalle: ` +
        `liima ja 2 × 4,5×50 jokaiseen päähän. Aseta alatakarima pohjalaudan päälle takareunaan ja ruuvaa se sivuihin ja ` +
        `alhaalta pohjalaudan läpi ${c.edgeScrews} ruuvilla. Liimaa reunalauta (${c.mm(c.lipH)} mm korkea) pohjalaudan etusyrjään ` +
        `alareunat tasan: se nousee ${c.mm(c.lipAbove)} mm hyllyn yläpuolelle, ettei pullo kaadu. Ruuvaa se sivuihin ja ${c.edgeScrews} ruuvilla ` +
        `pohjalaudan etusyrjään. Pulloille jää ${c.mm(c.bottleSpace)} mm korkeutta. Tarkista, että lävistäjät ovat yhtä pitkät, n. ${c.mm(c.diagonal)} mm.`,
    },
    rack: {
      title: 'Rakenna lasiteline',
      text: (c) =>
        (c.glassesLimited
          ? `Huom: tähän leveyteen mahtuu enintään ${c.maxGlasses} lasipaikkaa (pyydetty ${c.requestedGlasses}). `
          : '') +
        `Liimaa ja ruuvaa jokaisen 22×70-riman keskelle välirima (22×45 syrjällään) kahdella 4×40-ruuvilla riman alta: ` +
        `saat ${c.slats} T-rimaa. Käännä baari ylösalaisin ja kiinnitä T-rimat hyllyn alle edestä taakse välirima hyllyä vasten, ` +
        `rimojen väliin ${c.mm(c.gap)} mm rako (keskiväli ${c.mm(c.pitch)} mm). Reunimmaisen riman reuna on ${c.mm(c.rackOffset)} mm ` +
        `sivulaudan sisäpinnasta. Ruuvaa jokaiseen välirimaan 2 × 4×40 hyllyn läpi ylhäältä. Rakoja on ${c.glasses}: ` +
        `lasin varsi liukuu edestä rakoon ja jalka jää rimojen päälle ${c.mm(c.spacerH)} mm korkeaan väliin.`,
    },
    finish: {
      title: 'Pintakäsittely',
      text: () =>
        'Hio terävät reunat ja nurkat (karkeus 80 → 120). Poltettu pinta (valinnainen): polta puu kaasupolttimella ' +
        'tasaisesti tummaksi liikuttaen liekkiä koko ajan, harjaa hiiltynyt pinta teräsharjalla syiden suuntaan ja pyyhi pöly. ' +
        'Tee poltto ulkona tai hyvin tuuletetussa tilassa palamattomalla alustalla, pidä sammutin lähellä ja anna puun jäähtyä. ' +
        'Viimeistele öljyllä tai vahalla. Vaihtoehtoisesti petsaa tai öljyä puu ilman polttoa.',
    },
    mount: {
      title: 'Kiinnitä seinään',
      text: (c) =>
        `Merkitse seinään kaksi reikää ylätakariman kohdalle ${c.mm(c.railCenterFromTop)} mm sivulautojen yläpään alapuolelle ja ` +
        `${c.mm(c.wallScrewInset)} mm sivulautojen sisäpinnasta. Tarkista vesivaa'alla, että reiät ovat samalla korolla. ` +
        'Käytä seinämateriaalin mukaista kiinnitystä: betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, kipsilevyyn ' +
        'levytulppa tai mieluiten ruuvi suoraan runkotolppaan, puuseinään ruuvi suoraan. Porakoneen terä valitaan seinän mukaan. ' +
        'Esiporaa takarimaan 5 mm reiät ja ruuvaa baari seinään 2 × 5×80-ruuvilla. Täysi pullohylly on painava: tarkista kiinnitys ennen kuormitusta.',
    },
  },
};

const en: WallBarTexts = {
  name: 'Wall bar shelf',
  description:
    'A wall-mounted bottle shelf with a tall front lip and a wine glass rack underneath. Optional charred finish.',
  params: {
    width: 'Width',
    height: 'Height',
    depth: 'Depth',
    depthHelp: 'Width of the side boards from the wall forward. Sides and shelf are ripped from a wider board if needed.',
    glasses: 'Glass slots',
    glassesHelp: 'Wine glass slots under the shelf. 0 = no glass rack.',
  },
  parts: {
    side: (r) => (r ? `Side board (ripped to ${r} mm wide)` : 'Side board'),
    top: (r) => (r ? `Top board (ripped to ${r} mm wide)` : 'Top board'),
    backRail: 'Back rail',
    shelf: (r) => (r ? `Shelf board (ripped to ${r} mm wide)` : 'Shelf board'),
    lip: 'Front lip',
    glassSpacer: 'Glass rack spacer',
    glassSlat: 'Glass rack slat',
  },
  notes: {
    screw45: (c) =>
      `Through the sides into the cross pieces: 2 per end (${c.sideScrews} pcs); top board to back rail, shelf to back rail and front lip to shelf: ${c.edgeScrews} pcs each`,
    screw40: (c) => `Glass rack: 2 per spacer through the shelf and 2 per slat into the spacer (${c.rackScrews} pcs)`,
    screw80: 'Wall mounting through the upper back rail (or a screw suited to the wall material)',
    wallPlug: 'Wall mounting: choose the plug to suit the wall material',
    glue: 'All wood joints',
  },
  steps: {
    cut: {
      title: 'Cut and rip the parts',
      text: (c) =>
        `From a ${c.sideProfile} board, cut 2 side boards at ${c.mm(c.H)} mm and the top board at ${c.mm(c.Wi)} mm` +
        (c.sideRipped ? ` and rip them to ${c.mm(c.D)} mm wide` : '') +
        `. From a ${c.shelfProfile} board, cut the shelf board at ${c.mm(c.Wi)} mm` +
        (c.shelfRipped ? ` and rip it to ${c.mm(c.shelfDepth)} mm wide` : '') +
        `. From 22×95, cut 2 back rails at ${c.mm(c.Wi)} mm, and from 22×120, the front lip at ${c.mm(c.Wi)} mm.` +
        (c.hasRack
          ? ` For the glass rack: ${c.slats} slats of 22×70 and ${c.slats} spacers of 22×45, all at ${c.mm(c.slatLen)} mm.`
          : '') +
        ' Mark every crosscut with a try square: square ends on the cross pieces keep the frame square.',
    },
    mark: {
      title: 'Mark the side boards',
      text: (c) =>
        `Lay the side boards side by side as mirror images (back edges facing each other) and mark on the inside faces: the top surface of the top board ${c.mm(c.topInset)} mm ` +
        `from the upper end, and the upper back rail below it at ${c.mm(c.upperRailTop)}–${c.mm(c.upperRailBottom)} mm from the upper end, flush with the back edge. ` +
        (c.shelfBottom > 0
          ? `The underside of the shelf board goes ${c.mm(c.shelfBottom)} mm from the lower end so the glass rack fits below it. `
          : 'The underside of the shelf board is flush with the lower end of the sides. ') +
        `The top edge of the lower back rail is ${c.mm(c.lowerRailTop)} mm from the lower end. ` +
        'Mark the screw holes on the center line of each cross piece and pre-drill them through the side board with a 3 mm bit.',
    },
    frame: {
      title: 'Assemble the upper part',
      text: (c) =>
        `Fit the top board (${c.mm(c.Wi)} mm) and the upper back rail between the side boards on the marks so that the back rail is ` +
        `under the top board and the back edges are flush (against the wall). Glue and fasten each end with two 4.5×50 screws ` +
        `through the side board. Screw the top board to the top edge of the back rail with ${c.edgeScrews} screws. Check with a try square that the sides are square.`,
    },
    shelf: {
      title: 'Install the bottle shelf',
      text: (c) =>
        `Screw the shelf board (${c.mm(c.Wi)} × ${c.mm(c.shelfDepth)} mm) between the sides on the marks with its back edge flush with the back of the sides: ` +
        `glue and 2 × 4.5×50 at each end. Place the lower back rail on the shelf at the back and screw it to the sides and ` +
        `from below through the shelf with ${c.edgeScrews} screws. Glue the front lip (${c.mm(c.lipH)} mm high) to the front edge of the shelf ` +
        `with the bottom edges flush: it rises ${c.mm(c.lipAbove)} mm above the shelf so bottles cannot tip over. Screw it to the sides and with ${c.edgeScrews} screws ` +
        `into the front edge of the shelf. There is ${c.mm(c.bottleSpace)} mm of height for bottles. Check that the diagonals are equal, about ${c.mm(c.diagonal)} mm.`,
    },
    rack: {
      title: 'Build the glass rack',
      text: (c) =>
        (c.glassesLimited
          ? `Note: this width fits at most ${c.maxGlasses} glass slots (requested ${c.requestedGlasses}). `
          : '') +
        `Glue and screw a spacer (22×45 on edge) to the center of each 22×70 slat with two 4×40 screws from below the slat: ` +
        `you get ${c.slats} T-rails. Turn the bar upside down and fasten the T-rails under the shelf front to back with the spacer against the shelf, ` +
        `leaving a ${c.mm(c.gap)} mm gap between slats (${c.mm(c.pitch)} mm center to center). The outermost slat is ${c.mm(c.rackOffset)} mm ` +
        `from the inside face of the side board. Drive 2 × 4×40 through the shelf from above into each spacer. There are ${c.glasses} slots: ` +
        `the stem of a glass slides into a slot from the front and the foot rests on the slats in the ${c.mm(c.spacerH)} mm high space.`,
    },
    finish: {
      title: 'Surface finish',
      text: () =>
        'Sand sharp edges and corners (80 → 120 grit). Charred finish (optional): char the wood evenly dark with a gas torch, ' +
        'keeping the flame moving, then brush the charred surface with a wire brush along the grain and wipe off the dust. ' +
        'Char outdoors or in a well-ventilated space on a non-combustible surface, keep an extinguisher at hand and let the wood cool. ' +
        'Finish with oil or wax. Alternatively, stain or oil the wood without charring.',
    },
    mount: {
      title: 'Mount on the wall',
      text: (c) =>
        `Mark two holes on the wall at the upper back rail, ${c.mm(c.railCenterFromTop)} mm below the upper end of the side boards and ` +
        `${c.mm(c.wallScrewInset)} mm from the inside faces of the side boards. Check with a spirit level that the holes are level. ` +
        'Use fixings that suit the wall material: in concrete or brick, an 8 mm hole and a wall plug; in plasterboard, ' +
        'a plasterboard anchor or preferably a screw straight into a stud; in a timber wall, screw straight in. Choose the drill bit to suit the wall. ' +
        'Pre-drill 5 mm holes in the back rail and screw the bar to the wall with 2 × 5×80 screws. A full bottle shelf is heavy: check the fixing before loading it.',
    },
  },
};

export const WALL_BAR_TEXTS: Record<Lang, WallBarTexts> = { fi, en };
