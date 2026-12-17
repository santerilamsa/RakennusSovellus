import type { Lang } from '../i18n/lang';

// Köynnöstuen tekstit kielittäin. Laskenta on trellis.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface TrellisTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  /** Pystyn kokonaispituus. */
  H: number;
  /** Maahan menevä osa pystyistä. */
  ground: number;
  /** Ruudukon korkeus maanpinnasta. */
  above: number;
  horizontal: number;
  vertical: number;
  /** Vaakalistojen keskinäinen väli. */
  hPitch: number;
  /** Pystylistojen keskinäinen väli. */
  vPitch: number;
  railScrews: number;
  slatScrews: number;
  /** Kokonaissyvyys. */
  depth: number;
}

type Text = (c: TrellisTextCtx) => string;

export interface TrellisTexts {
  name: string;
  description: string;
  params: { width: string; height: string; heightHelp: string };
  parts: { post: string; rail: string; slat: string };
  notes: { screw50: Text; screw40: Text };
  steps: {
    cut: { title: string; text: Text };
    rails: { title: string; text: Text };
    slats: { title: string; text: Text };
    finish: { title: string; text: Text };
    place: { title: string; text: Text };
  };
}

const fi: TrellisTexts = {
  name: 'Köynnöstuki',
  description: 'Maahan pystytettävä köynnöstuki: kaksi pystyä ja ruudukko, jota pitkin köynnöskasvit, herneet ja pavut kiipeävät.',
  params: {
    width: 'Leveys',
    height: 'Korkeus',
    heightHelp: 'Pystyjen kokonaispituus. Alimmat 400 mm menevät maahan, joten maanpinnan päälle jää 400 mm vähemmän.',
  },
  parts: { post: 'Pysty', rail: 'Vaakalista', slat: 'Pystylista' },
  notes: {
    screw50: (c) => `Vaakalistat pystyihin listan läpi: 2 / pysty (${c.railScrews} kpl)`,
    screw40: (c) => `Pystylistat vaakalistoihin: 1 / risteys (${c.slatScrews} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta 2 pystyä ${c.mm(c.H)} mm. Sahaa 22×45-listasta ${c.horizontal} vaakalistaa ${c.mm(c.W)} mm ja ${c.vertical} pystylistaa ${c.mm(c.above)} mm. ` +
        'Käytä ulkokäyttöön painekyllästettyä tai maalattua puuta ja merkitse katkaisut kulmaviivaimella.',
    },
    rails: {
      title: 'Kiinnitä vaakalistat pystyihin',
      text: (c) =>
        `Aseta pystyt maahan makuulleen ${c.mm(c.W - 96)} mm:n välein (ulkoreunat ${c.mm(c.W)} mm). Merkitse pystyihin ${c.horizontal} listan paikat maanpinnan tasolta (${c.mm(c.ground)} mm pystyn alapäästä) ylös tasaisin ${c.mm(c.hPitch)} mm:n välein, ylimmän ollessa pystyjen yläpään tasalla. ` +
        'Ruuvaa vaakalistat pystyjen etupintaan esiporaten 2 × 4,5×50 / pysty ja tarkista jokaisen listan suoruus kulmaviivaimella.',
    },
    slats: {
      title: 'Asenna pystylistat',
      text: (c) =>
        `Ruuvaa ${c.vertical} pystylistaa vaakalistojen eteen ${c.mm(c.vPitch)} mm:n välein, uloimmat pystyjen ulkoreunojen tasalle. ` +
        `Käytä 4×40-ruuveja, yksi ruuvi jokaiseen risteykseen (${c.slatScrews} kpl). Ruudukon korkeus maanpinnasta on ${c.mm(c.above)} mm.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja pinnat, jotta köynnökset ja kädet eivät tartu säleisiin. Käsittele tuki puuöljyllä tai kestävällä ulkomaalilla ennen pystytystä. ' +
        'Käsittele erityisesti pystyjen alapäät, jotka menevät maahan.',
    },
    place: {
      title: 'Pystytä paikalleen',
      text: (c) =>
        `Kaiva kaksi kuoppaa, joiden keskipisteiden väli on ${c.mm(c.W - 48)} mm, ${c.mm(c.ground)} mm:n syvyyteen. ` +
        'Nosta tuki kuoppiin, tarkista pystysuoruus vesivaakaa käyttäen molemmista suunnista ja tiivistä maa tiukasti pystyjen ympärille (tai valuta betonilla). Kylvä tai istuta kasvit tuen juureen.',
    },
  },
};

const en: TrellisTexts = {
  name: 'Trellis',
  description: 'A freestanding garden trellis: two posts set in the ground and a grid for climbing plants, peas and beans.',
  params: {
    width: 'Width',
    height: 'Height',
    heightHelp: 'Overall length of the posts. The lowest 400 mm go into the ground, so 400 mm less shows above the soil.',
  },
  parts: { post: 'Post', rail: 'Horizontal rail', slat: 'Vertical slat' },
  notes: {
    screw50: (c) => `Rails to the posts through the rail: 2 per post (${c.railScrews} pcs)`,
    screw40: (c) => `Vertical slats to the rails: 1 per crossing (${c.slatScrews} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×48, cut 2 posts at ${c.mm(c.H)} mm. From 22×45, cut ${c.horizontal} horizontal rails at ${c.mm(c.W)} mm and ${c.vertical} vertical slats at ${c.mm(c.above)} mm. ` +
        'Use pressure-treated or painted wood outdoors and mark each crosscut with a try square.',
    },
    rails: {
      title: 'Fix the rails to the posts',
      text: (c) =>
        `Lay the posts flat ${c.mm(c.W - 96)} mm apart (outer edges ${c.mm(c.W)} mm). Mark ${c.horizontal} rail positions on the posts starting at ground level (${c.mm(c.ground)} mm from the lower end of the post) and moving up in even ${c.mm(c.hPitch)} mm steps, the top rail flush with the top of the posts. ` +
        'Screw the rails to the front faces of the posts, pre-drilled, 2 × 4.5×50 per post, and check each rail with a try square.',
    },
    slats: {
      title: 'Fit the vertical slats',
      text: (c) =>
        `Screw ${c.vertical} vertical slats over the rails at ${c.mm(c.vPitch)} mm intervals, the outer ones flush with the outer edges of the posts. ` +
        `Use 4×40 screws, one per crossing (${c.slatScrews} pcs). The grid height above ground is ${c.mm(c.above)} mm.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and faces so that climbing plants and hands do not catch on the slats. Treat the trellis with wood oil or exterior paint before erecting it. ' +
        'Pay special attention to the lower ends of the posts that go into the ground.',
    },
    place: {
      title: 'Erect it',
      text: (c) =>
        `Dig two holes ${c.mm(c.ground)} mm deep with their centres ${c.mm(c.W - 48)} mm apart. ` +
        'Lift the trellis into the holes, check it is plumb in both directions with a spirit level and pack the soil firmly around the posts (or set in concrete). Sow or plant at the foot of the trellis.',
    },
  },
};

export const TRELLIS_TEXTS: Record<Lang, TrellisTexts> = { fi, en };
