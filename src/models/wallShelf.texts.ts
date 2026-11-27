import type { Lang } from '../i18n/lang';

// Seinähyllyn tekstit kielittäin. Laskenta on wallShelf.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (WallShelfTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface WallShelfTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  H: number;
  D: number;
  /** Sivujen väli = ripustusrimojen pituus. */
  Wi: number;
  boardProfile: string;
  ripped: boolean;
  levels: number;
  requestedLevels: number;
  maxLevels: number;
  levelsLimited: boolean;
  /** Tasojen alapinnat sivujen alapäästä (pyöristetty). */
  levelMarks: number[];
  /** Tasojen alapintojen väli (pyöristetty). */
  pitch: number;
  /** Vapaa korkeus tasojen välissä (pyöristetty). */
  gap: number;
  hasDivider: boolean;
  /** Yhden tasokappaleen pituus (jakajan kanssa puolikas). */
  shelfLen: number;
  shelfPieces: number;
  dividerProfile: string;
  dividerRipped: boolean;
  dividerDepth: number;
  /** Leveys, jota leveämpään tulee keskijakaja. */
  dividerAbove: number;
  rails: number;
  railProfile: string;
  railW: number;
  /** Ylemmän riman keskilinja sivujen yläpäästä. */
  railCenterFromTop: number;
  /** Alemman riman keskilinja sivujen alapäästä. */
  lowerRailCenterFromBottom: number;
  wallScrewsPerRail: number;
  wallScrews: number;
  wallScrewInset: number;
  edgeScrews: number;
  shelfScrews: number;
  railEndScrews: number;
  dividerRailScrews: number;
  screws50: number;
  /** Suositeltu kuorma kg / taso. */
  loadPerLevel: number;
  diagonal: number;
}

type Text = (c: WallShelfTextCtx) => string;
/** Osan nimi; `rip` on halkaisuleveys valmiiksi muotoiltuna, jos osa halkaistaan. */
type RipName = (rip?: string) => string;

export interface WallShelfTexts {
  name: string;
  description: string;
  params: {
    width: string;
    widthHelp: string;
    height: string;
    depth: string;
    depthHelp: string;
    levels: string;
    levelsHelp: string;
  };
  parts: {
    side: RipName;
    /** `half` = keskijakajan kanssa taso tehdään kahtena puolikkaana. */
    shelf: (rip: string | undefined, half: boolean) => string;
    divider: RipName;
    hangingRail: string;
  };
  notes: { screw45: Text; screw80: Text; wallPlug: string; glue: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    divider: { title: string; text: Text };
    frame: { title: string; text: Text };
    rails: { title: string; text: Text };
    finish: { title: string; text: Text };
    mount: { title: string; text: Text };
  };
}

const fiList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ja ${xs[xs.length - 1]}`);
const enList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const fi: WallShelfTexts = {
  name: 'Seinähylly',
  description:
    'Avoin seinään ripustettava kirjahylly: kaksi sivulautaa, 2–5 tasaisesti jaettua tasoa ja takana ripustusrimat. Leveään hyllyyn tulee keskijakaja.',
  params: {
    width: 'Leveys',
    widthHelp: 'Yli 800 mm leveään hyllyyn tulee keskelle pystyjakaja, ettei taso taivu.',
    height: 'Korkeus',
    depth: 'Syvyys',
    depthHelp: 'Sivulautojen ja tasojen leveys seinästä eteen. Laudat halkaistaan tarvittaessa leveämmästä.',
    levels: 'Tasot',
    levelsHelp: 'Hyllytasojen määrä alin ja ylin mukaan lukien. Tasot jakautuvat tasaisesti korkeudelle.',
  },
  parts: {
    side: (r) => (r ? `Sivulauta (halkaistu ${r} mm leveäksi)` : 'Sivulauta'),
    shelf: (r, half) => {
      const base = half ? 'Hyllytaso, puolikas' : 'Hyllytaso';
      return r ? `${base} (halkaistu ${r} mm leveäksi)` : base;
    },
    divider: (r) => (r ? `Keskijakaja (halkaistu ${r} mm leveäksi)` : 'Keskijakaja'),
    hangingRail: 'Ripustusrima',
  },
  notes: {
    screw45: (c) =>
      `Tasot sivuihin${c.hasDivider ? ' ja jakajaan' : ''}: 2 / pää (${c.shelfScrews} kpl); rimat sivuihin: 2 / pää (${c.railEndScrews} kpl); ` +
      `tason läpi rimaan: ${c.edgeScrews} / rima` +
      (c.hasDivider ? `; rimojen läpi jakajaan: 2 / rima (${c.dividerRailScrews} kpl)` : ''),
    screw80: (c) =>
      `Seinäkiinnitys ripustusrimojen läpi: ${c.wallScrewsPerRail} / rima (tai seinämateriaalin mukainen ruuvi)`,
    wallPlug: 'Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan',
    glue: 'Kaikki puuliitokset',
  },
  steps: {
    cut: {
      title: 'Sahaa ja halkaise osat',
      text: (c) =>
        (c.levelsLimited
          ? `Huom: ${c.mm(c.H)} mm korkeuteen mahtuu enintään ${c.maxLevels} tasoa (pyydetty ${c.requestedLevels}), jotta tasojen väliin jää vähintään 120 mm. `
          : '') +
        `Sahaa ${c.boardProfile}-laudasta 2 sivulautaa ${c.mm(c.H)} mm ja ` +
        (c.hasDivider
          ? `${c.shelfPieces} tasonpuolikasta ${c.mm(c.shelfLen)} mm (${c.levels} tasoa)`
          : `${c.levels} hyllytasoa ${c.mm(c.shelfLen)} mm`) +
        (c.ripped ? ` ja halkaise ne ${c.mm(c.D)} mm leveiksi` : '') +
        '.' +
        (c.hasDivider
          ? ` Sahaa ${c.dividerProfile}-laudasta keskijakaja ${c.mm(c.H)} mm` +
            (c.dividerRipped ? ` ja halkaise se ${c.mm(c.dividerDepth)} mm leveäksi` : '') +
            ': se on 22 mm sivuja kapeampi, jotta ripustusrimat mahtuvat sen taakse.'
          : '') +
        ` Sahaa ${c.railProfile}-laudasta ${c.rails === 2 ? '2 ripustusrimaa' : 'ripustusrima'} ${c.mm(c.Wi)} mm. ` +
        'Merkitse katkaisut kulmaviivaimella: suorat päät pitävät hyllyn suorakulmaisena.',
    },
    mark: {
      title: 'Merkitse tasojen paikat',
      text: (c) =>
        `Aseta sivulaudat vierekkäin peilikuviksi (takasyrjät vastakkain)${c.hasDivider ? ' ja keskijakaja niiden väliin alapäät tasan' : ''}. ` +
        `Merkitse sisäpintoihin tasojen alapinnat alapäästä: ${fiList(c.levelMarks.map((m) => `${c.mm(m)} mm`))}. ` +
        `Tasojen väli on ${c.mm(c.pitch)} mm, joten tavaroille jää ${c.mm(c.gap)} mm korkeutta. Ylin taso on sivujen yläpään tasalla. ` +
        'Merkitse ruuvikohdat jokaisen tason keskilinjalle n. 30 mm etu- ja takasyrjästä ja esiporaa ne 3 mm terällä.' +
        (c.hasDivider
          ? ' Porrasta jakajan ruuvit: vasemmalta tulevat 30 ja 80 mm takasyrjästä, oikealta 55 ja 105 mm, etteivät ne osu toisiinsa.'
          : ''),
    },
    divider: {
      title: 'Kokoa tasot keskijakajaan',
      text: (c) =>
        `Yli ${c.mm(c.dividerAbove)} mm leveässä hyllyssä 22 mm taso taipuisi kirjojen alla, joten tasot tehdään kahtena ` +
        `${c.mm(c.shelfLen)} mm puolikkaana ja keskelle tulee pystyjakaja: jänneväli puolittuu ja taipuma jää murto-osaan. ` +
        'Aseta jakaja kyljelleen ja liimaa ja ruuvaa vasemmat puolikkaat sen merkkeihin 2 × 4,5×50 jakajan läpi, takasyrjät ' +
        '22 mm jakajan takasyrjän yli (rimojen tila). Käännä ja kiinnitä oikeat puolikkaat samoin porrastetuin ruuvein. ' +
        'Tarkista kulmaviivaimella, että tasot ovat suorassa kulmassa jakajaan nähden.',
    },
    frame: {
      title: 'Kokoa runko',
      text: (c) =>
        (c.hasDivider
          ? 'Aseta tasot jakajineen sivulautojen väliin merkkien kohdalle. '
          : `Aseta ${c.levels} tasoa (${c.mm(c.shelfLen)} mm) sivulautojen väliin merkkien kohdalle. `) +
        'Ala- ja ylätason päät tulevat sivujen päiden tasalle, ja kaikkien tasojen takasyrjät ovat sivujen takasyrjän tasalla. ' +
        'Liimaa ja ruuvaa jokainen pää kahdella 4,5×50-ruuvilla sivulaudan läpi. ' +
        `Mittaa lävistäjät ennen liiman kuivumista: niiden pitää olla yhtä pitkät, n. ${c.mm(c.diagonal)} mm.`,
    },
    rails: {
      title: 'Kiinnitä ripustusrimat',
      text: (c) =>
        `Aseta ${c.railProfile}-ripustusrima ylimmän tason alle takasyrjää vasten niin, että sen takapinta on sivujen takasyrjän tasalla (seinää vasten)` +
        (c.rails === 2 ? '. Aseta toinen rima samoin alimman tason päälle takareunaan' : '') +
        '. Liimaa ja ruuvaa rimojen päät sivuihin 2 × 4,5×50 ja ' +
        `ruuvaa tason läpi riman syrjään ${c.edgeScrews} ruuvia tasaisin välein.` +
        (c.hasDivider
          ? ' Ruuvaa lopuksi rimojen läpi takaa kaksi ruuvia jakajan takasyrjään: näin jakaja ja tasojen keskikohdat roikkuvat rimoista eivätkä notkahda.'
          : ''),
    },
    finish: {
      title: 'Pintakäsittely',
      text: () =>
        'Hio terävät reunat ja nurkat (karkeus 80 → 120) ja erityisesti tasojen etusyrjät pyöreiksi. ' +
        'Pyyhi pöly ja käsittele hylly öljyllä, vahalla, petsillä tai maalilla. Anna kuivua ohjeen mukaan ennen kuormitusta.',
    },
    mount: {
      title: 'Kiinnitä seinään',
      text: (c) =>
        `Merkitse seinään ${c.wallScrewsPerRail} reikää ylemmän riman kohdalle ${c.mm(c.railCenterFromTop)} mm sivujen yläpään alapuolelle, ` +
        `${c.mm(c.wallScrewInset)} mm sivulautojen sisäpinnasta` +
        (c.hasDivider ? ` ja yksi ${c.mm(c.wallScrewInset)} mm jakajan vierestä` : '') +
        (c.rails === 2
          ? `, ja samat kohdat alemmalle rimalle ${c.mm(c.lowerRailCenterFromBottom)} mm alapään yläpuolelle`
          : '') +
        `. Tarkista vesivaa'alla, että reiät ovat samalla korolla. ` +
        'Käytä seinämateriaalin mukaista kiinnitystä: betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, kipsilevyyn ' +
        'levytulppa tai mieluiten ruuvi suoraan runkotolppaan, puuseinään ruuvi suoraan. ' +
        `Esiporaa rimoihin 5 mm reiät ja ruuvaa hylly seinään ${c.wallScrews} × 5×80-ruuvilla. ` +
        `Kuormita tasoa enintään n. ${c.loadPerLevel} kg tasaisesti jaettuna ja laita painavimmat tavarat alimmalle tasolle.`,
    },
  },
};

const en: WallShelfTexts = {
  name: 'Wall shelf',
  description:
    'An open wall-mounted bookshelf: two side boards, 2–5 evenly spaced shelves and hanging rails at the back. A wide shelf gets a center divider.',
  params: {
    width: 'Width',
    widthHelp: 'A shelf wider than 800 mm gets a vertical center divider so the shelves do not sag.',
    height: 'Height',
    depth: 'Depth',
    depthHelp: 'Width of the side boards and shelves from the wall forward. Boards are ripped from a wider one if needed.',
    levels: 'Shelves',
    levelsHelp: 'Number of shelves, including the bottom and top ones. Shelves are spaced evenly over the height.',
  },
  parts: {
    side: (r) => (r ? `Side board (ripped to ${r} mm wide)` : 'Side board'),
    shelf: (r, half) => {
      const base = half ? 'Shelf, half' : 'Shelf';
      return r ? `${base} (ripped to ${r} mm wide)` : base;
    },
    divider: (r) => (r ? `Center divider (ripped to ${r} mm wide)` : 'Center divider'),
    hangingRail: 'Hanging rail',
  },
  notes: {
    screw45: (c) =>
      `Shelves to the sides${c.hasDivider ? ' and divider' : ''}: 2 per end (${c.shelfScrews} pcs); rails to the sides: 2 per end (${c.railEndScrews} pcs); ` +
      `through the shelf into the rail: ${c.edgeScrews} per rail` +
      (c.hasDivider ? `; through the rails into the divider: 2 per rail (${c.dividerRailScrews} pcs)` : ''),
    screw80: (c) =>
      `Wall mounting through the hanging rails: ${c.wallScrewsPerRail} per rail (or a screw suited to the wall material)`,
    wallPlug: 'Wall mounting: choose the plug to suit the wall material',
    glue: 'All wood joints',
  },
  steps: {
    cut: {
      title: 'Cut and rip the parts',
      text: (c) =>
        (c.levelsLimited
          ? `Note: a height of ${c.mm(c.H)} mm fits at most ${c.maxLevels} shelves (requested ${c.requestedLevels}) to leave at least 120 mm between them. `
          : '') +
        `From a ${c.boardProfile} board, cut 2 side boards at ${c.mm(c.H)} mm and ` +
        (c.hasDivider
          ? `${c.shelfPieces} shelf halves at ${c.mm(c.shelfLen)} mm (${c.levels} shelves)`
          : `${c.levels} shelves at ${c.mm(c.shelfLen)} mm`) +
        (c.ripped ? ` and rip them to ${c.mm(c.D)} mm wide` : '') +
        '.' +
        (c.hasDivider
          ? ` From a ${c.dividerProfile} board, cut the center divider at ${c.mm(c.H)} mm` +
            (c.dividerRipped ? ` and rip it to ${c.mm(c.dividerDepth)} mm wide` : '') +
            ': it is 22 mm narrower than the sides so the hanging rails fit behind it.'
          : '') +
        ` From a ${c.railProfile} board, cut ${c.rails === 2 ? '2 hanging rails' : 'the hanging rail'} at ${c.mm(c.Wi)} mm. ` +
        'Mark every crosscut with a try square: square ends keep the shelf unit square.',
    },
    mark: {
      title: 'Mark the shelf positions',
      text: (c) =>
        `Lay the side boards side by side as mirror images (back edges facing each other)${c.hasDivider ? ' with the center divider between them, lower ends flush' : ''}. ` +
        `On the inside faces, mark the undersides of the shelves from the lower end: ${enList(c.levelMarks.map((m) => `${c.mm(m)} mm`))}. ` +
        `The shelves are ${c.mm(c.pitch)} mm apart, leaving ${c.mm(c.gap)} mm of clear height. The top shelf is flush with the upper end of the sides. ` +
        'Mark the screw holes on the center line of each shelf about 30 mm from the front and back edges and pre-drill them with a 3 mm bit.' +
        (c.hasDivider
          ? ' Stagger the divider screws: from the left at 30 and 80 mm from the back edge, from the right at 55 and 105 mm, so they do not collide.'
          : ''),
    },
    divider: {
      title: 'Assemble the shelves on the center divider',
      text: (c) =>
        `In a shelf unit wider than ${c.mm(c.dividerAbove)} mm a 22 mm shelf would sag under books, so each shelf is made in two ` +
        `${c.mm(c.shelfLen)} mm halves with a vertical divider in the middle: the span is halved and the sag drops to a fraction. ` +
        'Lay the divider on its side, then glue and fasten the left halves on its marks with 2 × 4.5×50 through the divider, with the back edges ' +
        'projecting 22 mm past the back edge of the divider (room for the rails). Turn it over and fasten the right halves the same way with staggered screws. ' +
        'Check with a try square that the shelves are square to the divider.',
    },
    frame: {
      title: 'Assemble the frame',
      text: (c) =>
        (c.hasDivider
          ? 'Fit the shelves with the divider between the side boards on the marks. '
          : `Fit the ${c.levels} shelves (${c.mm(c.shelfLen)} mm) between the side boards on the marks. `) +
        'The bottom and top shelves are flush with the ends of the sides, and the back edges of all shelves are flush with the back edges of the sides. ' +
        'Glue and fasten each end with two 4.5×50 screws through the side board. ' +
        `Measure the diagonals before the glue sets: they must be equal, about ${c.mm(c.diagonal)} mm.`,
    },
    rails: {
      title: 'Fit the hanging rails',
      text: (c) =>
        `Place the ${c.railProfile} hanging rail under the top shelf at the back so that its back face is flush with the back edges of the sides (against the wall)` +
        (c.rails === 2 ? '. Place the second rail the same way on top of the bottom shelf at the back' : '') +
        '. Glue and fasten the rail ends to the sides with 2 × 4.5×50 and ' +
        `drive ${c.edgeScrews} screws through the shelf into the edge of the rail, evenly spaced.` +
        (c.hasDivider
          ? ' Finally, drive two screws from the back through each rail into the back edge of the divider: the divider and the middle of the shelves then hang from the rails and cannot sag.'
          : ''),
    },
    finish: {
      title: 'Surface finish',
      text: () =>
        'Sand sharp edges and corners (80 → 120 grit), rounding over the front edges of the shelves in particular. ' +
        'Wipe off the dust and finish the shelf with oil, wax, stain or paint. Let it dry as instructed before loading it.',
    },
    mount: {
      title: 'Mount on the wall',
      text: (c) =>
        `Mark ${c.wallScrewsPerRail} holes on the wall for the upper rail, ${c.mm(c.railCenterFromTop)} mm below the upper end of the sides and ` +
        `${c.mm(c.wallScrewInset)} mm from the inside faces of the side boards` +
        (c.hasDivider ? ` and one ${c.mm(c.wallScrewInset)} mm beside the divider` : '') +
        (c.rails === 2
          ? `, and the same positions for the lower rail ${c.mm(c.lowerRailCenterFromBottom)} mm above the lower end`
          : '') +
        '. Check with a spirit level that the holes are level. ' +
        'Use fixings that suit the wall material: in concrete or brick, an 8 mm hole and a wall plug; in plasterboard, ' +
        'a plasterboard anchor or preferably a screw straight into a stud; in a timber wall, screw straight in. ' +
        `Pre-drill 5 mm holes in the rails and screw the shelf to the wall with ${c.wallScrews} × 5×80 screws. ` +
        `Load each shelf with at most about ${c.loadPerLevel} kg spread evenly and put the heaviest items on the bottom shelf.`,
    },
  },
};

export const WALL_SHELF_TEXTS: Record<Lang, WallShelfTexts> = { fi, en };
