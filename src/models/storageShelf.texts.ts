import type { Lang } from '../i18n/lang';

// Varastohyllyn tekstit kielittäin. Laskenta on storageShelf.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (StorageShelfTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface StorageShelfTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  H: number;
  D: number;
  levels: number;
  requestedLevels: number;
  maxLevels: number;
  levelsLimited: boolean;
  postProfile: string;
  postTall: boolean;
  railLen: number;
  endLen: number;
  slatLen: number;
  slatsPerLevel: number;
  slatTotal: number;
  /** Tasolautojen rako. */
  slatGap: number;
  /** Tasojen väli (johteen alareunasta seuraavan alareunaan). */
  spacing: number;
  /** Alimman johteen alareuna lattiasta. */
  bottom: number;
  /** Vapaa korkeus tasolautojen ja seuraavan tason johteen välissä. */
  clear: number;
  /** Johteiden yläreunat lattiasta alhaalta ylös. */
  railTops: number[];
  /** Tolppien ulkokylkien väli. */
  postSpan: number;
  diagonal: number;
  sideDiagonal: number;
  railScrews: number;
  endScrews: number;
  slatScrews: number;
  wallScrews: number;
  heightToDepth: number;
}

type Text = (c: StorageShelfTextCtx) => string;

export interface StorageShelfTexts {
  name: string;
  description: string;
  params: { width: string; height: string; depth: string; levels: string; levelsHelp: string };
  parts: { post: string; rail: string; endRail: string; slat: string };
  notes: { screw80: Text; screw50: Text; screw40: Text; screw120: string; wallPlug: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    ends: { title: string; text: Text };
    rails: { title: string; text: Text };
    slats: { title: string; text: Text };
    finish: { title: string; text: Text };
    anchor: { title: string; text: Text };
  };
}

/** "a, b ja c" / "a, b and c" */
const list = (items: string[], and: string) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;

const fi: StorageShelfTexts = {
  name: 'Varastohylly',
  description:
    'Tukeva, vapaasti seisova autotalli- tai varastohylly: neljä tolppaa, jokaisella tasolla jykevä kehys ja lautataso. Kiinnitetään yläosasta seinään.',
  params: {
    width: 'Leveys',
    height: 'Korkeus',
    depth: 'Syvyys',
    levels: 'Tasot',
    levelsHelp: 'Tasojen määrä. Ylin taso on hyllyn yläpäässä, alimman alle jää noin 100 mm.',
  },
  parts: {
    post: 'Tolppa',
    rail: 'Pitkittäisjohde',
    endRail: 'Päätypuu',
    slat: 'Tasolauta',
  },
  notes: {
    screw80: (c) => `Pitkittäisjohteet tolppiin: 2 / liitos (${c.railScrews} kpl)`,
    screw50: (c) => `Päätypuut tolppien kylkiin: 2 / tolppa (${c.endScrews} kpl)`,
    screw40: (c) => `Tasolaudat johteisiin: 2 / pää (${c.slatScrews} kpl)`,
    screw120: 'Seinäkiinnitys ylimmän takajohteen läpi (tai seinämateriaalin mukainen ruuvi)',
    wallPlug: 'Seinäkiinnitys: valitse tulppa seinämateriaalin mukaan',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa ${c.postProfile}-puusta 4 tolppaa ${c.mm(c.H)} mm ja 48×98-puusta ${c.levels * 2} pitkittäisjohdetta ${c.mm(c.railLen)} mm. ` +
        `Sahaa 22×95-laudasta ${c.levels * 2} päätypuuta ${c.mm(c.endLen)} mm ja ${c.slatTotal} tasolautaa ${c.mm(c.slatLen)} mm ` +
        `(${c.slatsPerLevel} / taso). Merkitse katkaisut kulmaviivaimella: suorat päät pitävät hyllyn suorassa.`,
    },
    mark: {
      title: 'Merkitse tolpat',
      text: (c) =>
        (c.levelsLimited
          ? `Huom: tähän korkeuteen mahtuu enintään ${c.maxLevels} tasoa (pyydetty ${c.requestedLevels}). `
          : '') +
        `Aseta tolpat vierekkäin alapäät tasan ja merkitse kaikkiin kerralla johteiden yläreunat lattiasta: ${list(c.railTops.map((t) => c.mm(t)), 'ja')} mm. ` +
        `Tasojen väli on ${c.mm(c.spacing)} mm, ja tasolle jää vapaata korkeutta ${c.mm(c.clear)} mm. Alimman tason alle jää ${c.mm(c.bottom)} mm, ` +
        'joten lattian voi siivota ja kosteus pääsee tuulettumaan. Ylin johde tulee tolpan yläpäästä 22 mm alemmas, jotta tasolaudat jäävät tolppien tasalle.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Aseta etu- ja takatolppa lattialle rinnakkain niin, että niiden ulkopintojen väli on ${c.mm(c.endLen)} mm` +
        (c.postTall ? ' (48×98-tolppien leveä puoli syvyyssuuntaan). ' : '. ') +
        `Ruuvaa päätypuut tolppien ulkokylkeen merkkien kohdalle niin, että päätypuun yläreuna on merkin tasalla ja päät tolppien ulkopintojen tasalla: ` +
        `2 × 4,5×50 jokaiseen tolppaan esiporattuna. Tarkista kulmaviivaimella, että päätypuut ovat suorassa kulmassa tolppiin. Tee toinen pääty samoin peilikuvaksi.`,
    },
    rails: {
      title: 'Yhdistä päädyt johteilla',
      text: (c) =>
        `Nosta päädyt pystyyn ${c.mm(c.postSpan)} mm:n päähän toisistaan (tolppien ulkokyljet). Ruuvaa pitkittäisjohteet syrjälleen tolppien etu- ja takapintaan ` +
        `päätypuiden kanssa samalle korolle: johteen pää on päätypuun ulkopinnan tasalla. Esiporaa ja kiinnitä jokainen liitos 2 × 5×80. ` +
        `Aloita alimmasta ja ylimmästä tasosta, mittaa etupinnan lävistäjät (n. ${c.mm(c.diagonal)} mm) ja päädyn lävistäjät (n. ${c.mm(c.sideDiagonal)} mm) ` +
        'yhtä pitkiksi ja kiinnitä sitten välitasot. Johteet jäykistävät hyllyn pituussuunnassa, joten erillistä vinotukea ei tarvita, kun hylly kiinnitetään seinään.',
    },
    slats: {
      title: 'Asenna tasolaudat',
      text: (c) =>
        `Ladu jokaiselle tasolle ${c.slatsPerLevel} tasolautaa johteiden päälle edestä taakse niin, että laudan päät ovat johteiden ulkopintojen tasalla. ` +
        `Aseta reunimmaiset laudat tolppia vasten ja jaa loput tasaisesti: rako on n. ${c.mm(c.slatGap)} mm. Välikappaleena toimii sopivan paksuinen puupala. ` +
        'Ruuvaa jokainen lauta 2 × 4×40 kumpaankin johteeseen (esiporaa lähellä laudan päätä halkeamisen estämiseksi).',
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja laudan päät (karkeus 80 → 120), ettei tavaroita tai käsiä naarmuunnu. Kosteaan autotalliin tai ulkovarastoon ' +
        'hylly kannattaa käsitellä puuöljyllä tai maalata. Kuivaan varastoon käsittelemätön puu riittää.',
    },
    anchor: {
      title: 'Kiinnitä seinään',
      text: (c) =>
        `Hylly on korkea ja kapea (korkeus on ${c.mm(c.heightToDepth)} × syvyys): kiinnitä se aina yläosasta seinään, ettei se kaadu, kun sille kiipeää tai sitä kuormitetaan epätasaisesti. ` +
        `Nosta hylly paikalleen ja tarkista vesivaa'alla, että se on suorassa; kiilaa tarvittaessa tolppien alta. Poraa ylimmän takajohteen läpi ${c.wallScrews} reikää ` +
        'tasaisin välein ja merkitse ne seinään. Betoni- ja tiiliseinään 8 mm reikä ja yleistulppa, kipsilevyseinään ruuvi runkotolppaan, puuseinään ruuvi suoraan. ' +
        `Kiinnitä ${c.wallScrews} × 6×120-ruuvilla. Jos takana on jalkalista, laita johteen ja seinän väliin sen paksuinen välikappale. Kuormita raskaimmat tavarat alimmille tasoille.`,
    },
  },
};

const en: StorageShelfTexts = {
  name: 'Storage shelving unit',
  description:
    'A sturdy freestanding garage or storage shelf: four posts, a solid frame and a slatted deck on every level. Anchored to the wall at the top.',
  params: {
    width: 'Width',
    height: 'Height',
    depth: 'Depth',
    levels: 'Levels',
    levelsHelp: 'Number of shelf levels. The top level is at the top of the posts, with about 100 mm under the lowest one.',
  },
  parts: {
    post: 'Post',
    rail: 'Long rail',
    endRail: 'End cross piece',
    slat: 'Shelf slat',
  },
  notes: {
    screw80: (c) => `Long rails to posts: 2 per joint (${c.railScrews} pcs)`,
    screw50: (c) => `End cross pieces to the sides of the posts: 2 per post (${c.endScrews} pcs)`,
    screw40: (c) => `Shelf slats to rails: 2 per end (${c.slatScrews} pcs)`,
    screw120: 'Wall anchoring through the top back rail (or a screw suited to the wall material)',
    wallPlug: 'Wall anchoring: choose the plug to suit the wall material',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From ${c.postProfile}, cut 4 posts at ${c.mm(c.H)} mm, and from 48×98, ${c.levels * 2} long rails at ${c.mm(c.railLen)} mm. ` +
        `From 22×95, cut ${c.levels * 2} end cross pieces at ${c.mm(c.endLen)} mm and ${c.slatTotal} shelf slats at ${c.mm(c.slatLen)} mm ` +
        `(${c.slatsPerLevel} per level). Mark every crosscut with a try square: square ends keep the shelf square.`,
    },
    mark: {
      title: 'Mark the posts',
      text: (c) =>
        (c.levelsLimited
          ? `Note: this height fits at most ${c.maxLevels} levels (requested ${c.requestedLevels}). `
          : '') +
        `Lay the posts side by side with the lower ends flush and mark the top edges of the rails on all of them at once, measured from the floor: ${list(c.railTops.map((t) => c.mm(t)), 'and')} mm. ` +
        `The levels are ${c.mm(c.spacing)} mm apart, leaving ${c.mm(c.clear)} mm of clear height on each level. There is ${c.mm(c.bottom)} mm under the lowest level, ` +
        'so the floor can be cleaned and air can circulate. The top rail sits 22 mm below the upper end of the posts so the slats end up flush with the posts.',
    },
    ends: {
      title: 'Assemble the end frames',
      text: (c) =>
        `Lay a front and a back post on the floor in parallel so that their outer faces are ${c.mm(c.endLen)} mm apart` +
        (c.postTall ? ' (the wide face of the 48×98 posts running front to back). ' : '. ') +
        `Screw the end cross pieces to the outer side of the posts on the marks, with the top edge on the mark and the ends flush with the outer faces of the posts: ` +
        `2 × 4.5×50 into each post, pre-drilled. Check with a try square that the cross pieces are square to the posts. Build the other end frame the same way as a mirror image.`,
    },
    rails: {
      title: 'Join the end frames with rails',
      text: (c) =>
        `Stand the end frames up ${c.mm(c.postSpan)} mm apart (outer sides of the posts). Screw the long rails on edge to the front and back faces of the posts ` +
        `at the same height as the end cross pieces, with the rail ends flush with the outer faces of the cross pieces. Pre-drill and fasten each joint with 2 × 5×80. ` +
        `Start with the lowest and top levels, make the front diagonals (about ${c.mm(c.diagonal)} mm) and the end diagonals (about ${c.mm(c.sideDiagonal)} mm) equal, ` +
        'then fasten the middle levels. The rails brace the shelf lengthwise, so no separate diagonal brace is needed when the shelf is anchored to the wall.',
    },
    slats: {
      title: 'Install the shelf slats',
      text: (c) =>
        `Lay ${c.slatsPerLevel} slats on each level across the rails from front to back, with the slat ends flush with the outer faces of the rails. ` +
        `Place the outermost slats against the posts and space the rest evenly: the gap is about ${c.mm(c.slatGap)} mm. Use an offcut of the right thickness as a spacer. ` +
        'Fasten each slat with 2 × 4×40 into each rail (pre-drill near the end of the slat to prevent splitting).',
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and slat ends (80 → 120 grit) so they do not scratch items or hands. In a damp garage or outdoor shed, ' +
        'treat the shelf with wood oil or paint it. In a dry storeroom, untreated wood is fine.',
    },
    anchor: {
      title: 'Anchor to the wall',
      text: (c) =>
        `The shelf is tall and narrow (height is ${c.mm(c.heightToDepth)} × depth): always anchor it to the wall at the top so it cannot tip over when climbed on or loaded unevenly. ` +
        `Set the shelf in place and check with a spirit level that it is plumb; shim under the posts if needed. Drill ${c.wallScrews} evenly spaced holes through the top back rail ` +
        'and mark them on the wall. In concrete or brick, an 8 mm hole and a wall plug; in plasterboard, screw into a stud; in a timber wall, screw straight in. ' +
        `Fasten with ${c.wallScrews} × 6×120 screws. If there is a skirting board, put a spacer of the same thickness between the rail and the wall. Keep the heaviest items on the lowest levels.`,
    },
  },
};

export const STORAGE_SHELF_TEXTS: Record<Lang, StorageShelfTexts> = { fi, en };
