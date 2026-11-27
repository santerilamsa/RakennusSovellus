import type { Lang } from '../i18n/lang';

// Säilytysarkun tekstit kielittäin. Laskenta on storageChest.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (StorageChestTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface StorageChestTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 200", en "1,200". */
  mm: (v: number) => string;
  /** Rungon ulkomitat. */
  L: number;
  W: number;
  H: number;
  /** Seinän korkeus (= kannen alapinta). */
  Hw: number;
  /** Päätyseinien väli (pohjarimojen pituus). */
  Li: number;
  /** Etu- ja takaseinän väli (päätyseinän ja pohjalaudan pituus). */
  Wi: number;
  wallProfile: string;
  wallRows: number;
  /** Halkaistujen rivien leveydet valmiiksi muotoiltuina, jos halkaisua tarvitaan. */
  wallRip?: string[];
  bottomProfile: string;
  bottomRows: number;
  bottomRip?: string[];
  lidProfile: string;
  lidRows: number;
  lidRip?: string[];
  lidLen: number;
  lidDepth: number;
  overhang: number;
  postLen: number;
  /** Pohjalautojen yläpinta lattiasta = nurkkarimojen alapää. */
  bottomTop: number;
  lidBattens: number;
  lidBattenLen: number;
  /** Kannen päästä poikkiriman ulkoreunaan. */
  lidBattenInset: number;
  clearance: number;
  hingeInset: number;
  /** Sisäkorkeus pohjalaudoista kannen alapintaan. */
  innerHeight: number;
  diagonal: number;
  wallScrews: number;
  battenScrews: number;
  battenScrewsPerSide: number;
  screws50: number;
  bottomScrews: number;
  lidScrews: number;
  screws40: number;
}

type Text = (c: StorageChestTextCtx) => string;
/** Halkaistun osan nimi; leveydet valmiiksi muotoiltuina. */
type RipName = (widths: string[]) => string;

export interface StorageChestTexts {
  name: string;
  description: string;
  params: { length: string; width: string; height: string; sizeHelp: string; heightHelp: string };
  parts: {
    longWall: string;
    longWallRip: RipName;
    endWall: string;
    endWallRip: RipName;
    bottomBatten: string;
    bottomBoard: string;
    bottomBoardRip: RipName;
    cornerPost: string;
    lidBoard: string;
    lidBoardRip: RipName;
    lidBatten: string;
  };
  notes: { screw45: Text; screw40: Text; hinge: string; lidStay: string; glue: string };
  steps: {
    cut: { title: string; text: Text };
    ends: { title: string; text: Text };
    walls: { title: string; text: Text };
    bottom: { title: string; text: Text };
    lid: { title: string; text: Text };
    hinges: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fiRip = (base: string) => (w: string[]) =>
  w.length > 1 ? `${base} (halkaistu ${w.join(' ja ')} mm leveiksi)` : `${base} (halkaistu ${w[0]} mm leveäksi)`;
const enRip = (base: string) => (w: string[]) => `${base} (ripped to ${w.join(' and ')} mm wide)`;

/** "; viimeinen halkaistaan 61 mm leveäksi" / "; kaksi viimeistä halkaistaan 61 ja 62 mm leveiksi" */
const fiRipCut = (w: string[] | undefined, one: string, two: string, onePlural = false) =>
  !w
    ? ''
    : w.length > 1
      ? `; ${two} halkaistaan ${w.join(' ja ')} mm leveiksi`
      : `; ${one} halkaistaan ${w[0]} mm ${onePlural ? 'leveiksi' : 'leveäksi'}`;
const enRipCut = (w: string[] | undefined, one: string, two: string) =>
  !w ? '' : w.length > 1 ? `; ${two} are ripped to ${w.join(' and ')} mm wide` : `; ${one} is ripped to ${w[0]} mm wide`;

const fi: StorageChestTexts = {
  name: 'Säilytysarkku',
  description:
    'Kannellinen puuarkku leluille, tyynyille tai työkaluille. Kansi on saranoitu ja tukivarsi estää sitä putoamasta sormille.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Korkeus',
    sizeHelp: 'Rungon ulkomitat. Kansi ylittää rungon 10 mm päädyistä ja edestä.',
    heightHelp: 'Korkeus lattiasta kannen yläpintaan. Ylin seinälauta halkaistaan tarvittaessa.',
  },
  parts: {
    longWall: 'Etu-/takaseinän lauta',
    longWallRip: fiRip('Etu-/takaseinän ylälauta'),
    endWall: 'Päätyseinän lauta',
    endWallRip: fiRip('Päätyseinän ylälauta'),
    bottomBatten: 'Pohjarima',
    bottomBoard: 'Pohjalauta',
    bottomBoardRip: fiRip('Pohjalauta'),
    cornerPost: 'Nurkkarima',
    lidBoard: 'Kansilauta',
    lidBoardRip: fiRip('Kansilauta, etureuna'),
    lidBatten: 'Kannen poikkirima',
  },
  notes: {
    screw45: (c) =>
      `Seinälaudat nurkkarimoihin 2 / laudan pää (${c.wallScrews} kpl); seinien läpi pohjarimoihin (${c.battenScrews} kpl)`,
    screw40: (c) => `Pohjalaudat pohjarimoihin (${c.bottomScrews} kpl); poikkirimat kanteen (${c.lidScrews} kpl)`,
    hinge: 'Kannen saranat takaseinään (ruuvit tulevat saranoiden mukana)',
    lidStay: 'Pitää kannen auki ja estää sitä putoamasta: välttämätön, jos arkkua käyttävät lapset',
    glue: 'Seinälaudat nurkkarimoihin ja pohjarimat seiniin',
  },
  steps: {
    cut: {
      title: 'Sahaa ja halkaise osat',
      text: (c) =>
        `Seinät ${c.wallProfile}-laudasta, ${c.wallRows} riviä päällekkäin: ${2 * c.wallRows} etu- ja takaseinän lautaa ${c.mm(c.L)} mm ` +
        `ja ${2 * c.wallRows} päätyseinän lautaa ${c.mm(c.Wi)} mm` +
        fiRipCut(c.wallRip, 'ylimmän rivin laudat', 'kahden ylimmän rivin laudat', true) +
        `. Pohja ${c.bottomProfile}-laudasta: ${c.bottomRows} lautaa ${c.mm(c.Wi)} mm` +
        fiRipCut(c.bottomRip, 'viimeinen', 'kaksi viimeistä') +
        `. Kansi ${c.lidProfile}-laudasta: ${c.lidRows} lautaa ${c.mm(c.lidLen)} mm` +
        fiRipCut(c.lidRip, 'etummainen', 'kaksi etummaista') +
        `. 42×42-rimasta 4 nurkkarimaa ${c.mm(c.postLen)} mm ja 2 pohjarimaa ${c.mm(c.Li)} mm, 22×70-laudasta ` +
        `${c.lidBattens} kannen poikkirimaa ${c.mm(c.lidBattenLen)} mm. Halkaise laudat sirkkelillä ja hio sahattu syrjä ` +
        'sileäksi. Katkaise kaikki päät suoraan kulmaviivaimella: suorat päät pitävät arkun suorakulmaisena.',
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Aseta kaksi nurkkarimaa pöydälle ${c.mm(c.Wi - 84)} mm päähän toisistaan (ulkoreunat ${c.mm(c.Wi)} mm). Ruuvaa ` +
        `päätyseinän laudat rimoihin kokonaiset laudat alimmiksi ja halkaistu sahattu syrjä ylös. Alimman laudan alareuna jää ` +
        `${c.mm(c.bottomTop)} mm rimojen alapään alapuolelle (pohjarima ja pohjalauta tulevat siihen), ylimmän laudan yläreuna tasan ` +
        'rimojen yläpään kanssa. Liimaa ja esiporaa 3 mm terällä, 2 × 4,5×50 jokaiseen laudan päähän riman keskilinjalle ' +
        'riman ulkosyrjän puolelle, jotta etuseinän ruuvit mahtuvat viereen. Tee toinen pääty samoin.',
    },
    walls: {
      title: 'Kiinnitä etu- ja takaseinä',
      text: (c) =>
        `Nosta päädyt pystyyn ja ruuvaa etu- ja takaseinän laudat (${c.mm(c.L)} mm) nurkkarimoihin niin, että laudan pää on ` +
        'tasan päätyseinän ulkopinnan kanssa ja rivit ovat samalla korolla kuin päädyissä. Liimaa ja ruuvaa 2 × 4,5×50 jokaiseen ' +
        'laudan päähän. Siirrä ruuveja noin 20 mm korkeussuunnassa päätyseinän ruuveista, etteivät ne osu toisiinsa rimassa. ' +
        `Tarkista ennen liiman kuivumista, että lävistäjät ovat yhtä pitkät, n. ${c.mm(c.diagonal)} mm.`,
    },
    bottom: {
      title: 'Asenna pohja',
      text: (c) =>
        `Liimaa pohjarimat (${c.mm(c.Li)} mm) etu- ja takaseinän sisäpintaa vasten alareunan tasalle nurkkarimojen alle ja ` +
        `ruuvaa ne seinän läpi ${c.battenScrewsPerSide} ruuvilla 4,5×50 sekä päätyseinän läpi riman päähän. Aseta ${c.bottomRows} ` +
        `pohjalautaa (${c.mm(c.Wi)} mm) poikittain rimojen päälle tiiviisti vierekkäin nurkkarimojen alle ja ruuvaa jokainen ` +
        `lauta 2 × 4×40 kumpaankin rimaan. Arkun sisäkorkeudeksi jää ${c.mm(c.innerHeight)} mm.`,
    },
    lid: {
      title: 'Kokoa kansi',
      text: (c) =>
        `Aseta ${c.lidRows} kansilautaa (${c.mm(c.lidLen)} mm) pinta alaspäin tasaiselle alustalle tiiviisti vierekkäin, ` +
        `halkaistu lauta etureunaan. Kansi on ${c.mm(c.lidLen)} × ${c.mm(c.lidDepth)} mm: se ylittää rungon ${c.mm(c.overhang)} mm ` +
        `päädyistä ja edestä, takana se on tasan takaseinän kanssa. Merkitse poikkirimat (${c.lidBattens} kpl, ${c.mm(c.lidBattenLen)} mm) ` +
        `kannen keskelle leveyssuunnassa niin, että uloimpien rimojen ulkoreuna on ${c.mm(c.lidBattenInset)} mm kannen päästä` +
        (c.lidBattens > 2 ? ' ja kolmas rima on keskellä' : '') +
        `. Rimat jäävät ${c.mm(c.clearance)} mm irti seinistä: ne pitävät kannen paikallaan, ja kansi sulkeutuu kevyesti. ` +
        'Ruuvaa rimat riman läpi jokaiseen kansilautaan 2 × 4×40 (ruuvi menee 18 mm kansilautaan eikä tule läpi).',
    },
    hinges: {
      title: 'Saranat ja kannen tukivarsi',
      text: (c) =>
        `Nosta kansi paikalleen ja kiinnitä 2 saranaa (60 mm) takaseinän ulkopintaan ${c.mm(c.hingeInset)} mm kannen päistä niin, ` +
        'että tappi on kannen ja takaseinän rajan kohdalla: alempi lehti ylimpään seinälautaan, ylempi kannen takasyrjään. ' +
        'Esiporaa ruuvinreiät 2 mm terällä. Kiinnitä kannen tukivarsi toisen päädyn sisäpuolelle valmistajan ohjeen mukaan, ' +
        'jotta kansi pysyy auki eikä putoa. Tukivarsi on välttämätön, jos arkkua käyttävät lapset: raskas kansi voi muuten ' +
        'pudota sormille tai päähän. Älä asenna arkkuun lukkoa tai salpaa, jos lapset käyttävät sitä.',
    },
    finish: {
      title: 'Pintakäsittely',
      text: () =>
        'Hio pinnat ja pyöristä kaikki reunat ja nurkat, erityisesti kannen reunat (karkeus 80 → 120 → 180). ' +
        'Käsittele puu öljyllä, vahalla tai vesiohenteisella lakalla. Leluarkkuun valitse lelujen käyttöön soveltuva ' +
        '(EN 71-3) pintakäsittely ja anna sen kuivua kunnolla ennen käyttöä.',
    },
  },
};

const en: StorageChestTexts = {
  name: 'Storage chest',
  description:
    'A wooden chest with a lid for toys, cushions or tools. The lid is hinged and a lid stay keeps it from falling on fingers.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Height',
    sizeHelp: 'Outer dimensions of the body. The lid overhangs the body by 10 mm at the ends and front.',
    heightHelp: 'Height from the floor to the top of the lid. The top wall board is ripped if needed.',
  },
  parts: {
    longWall: 'Front/back wall board',
    longWallRip: enRip('Front/back wall top board'),
    endWall: 'End wall board',
    endWallRip: enRip('End wall top board'),
    bottomBatten: 'Bottom batten',
    bottomBoard: 'Bottom board',
    bottomBoardRip: enRip('Bottom board'),
    cornerPost: 'Corner post',
    lidBoard: 'Lid board',
    lidBoardRip: enRip('Lid board, front edge'),
    lidBatten: 'Lid batten',
  },
  notes: {
    screw45: (c) =>
      `Wall boards to corner posts, 2 per board end (${c.wallScrews} pcs); through the walls into the bottom battens (${c.battenScrews} pcs)`,
    screw40: (c) => `Bottom boards to bottom battens (${c.bottomScrews} pcs); battens to lid (${c.lidScrews} pcs)`,
    hinge: 'Lid hinges on the back wall (screws come with the hinges)',
    lidStay: 'Holds the lid open and keeps it from falling: essential if children use the chest',
    glue: 'Wall boards to corner posts and bottom battens to the walls',
  },
  steps: {
    cut: {
      title: 'Cut and rip the parts',
      text: (c) =>
        `Walls from ${c.wallProfile}, ${c.wallRows} rows stacked: ${2 * c.wallRows} front and back wall boards at ${c.mm(c.L)} mm ` +
        `and ${2 * c.wallRows} end wall boards at ${c.mm(c.Wi)} mm` +
        enRipCut(c.wallRip, 'the top row', 'the two top rows') +
        `. Bottom from ${c.bottomProfile}: ${c.bottomRows} boards at ${c.mm(c.Wi)} mm` +
        enRipCut(c.bottomRip, 'the last one', 'the last two') +
        `. Lid from ${c.lidProfile}: ${c.lidRows} boards at ${c.mm(c.lidLen)} mm` +
        enRipCut(c.lidRip, 'the front one', 'the two front ones') +
        `. From 42×42, 4 corner posts at ${c.mm(c.postLen)} mm and 2 bottom battens at ${c.mm(c.Li)} mm; from 22×70, ` +
        `${c.lidBattens} lid battens at ${c.mm(c.lidBattenLen)} mm. Rip the boards with a circular saw and sand the sawn edge ` +
        'smooth. Mark every crosscut with a try square: square ends keep the chest square.',
    },
    ends: {
      title: 'Assemble the ends',
      text: (c) =>
        `Lay two corner posts on the bench ${c.mm(c.Wi - 84)} mm apart (outer edges ${c.mm(c.Wi)} mm). Screw the end wall boards ` +
        'to the posts with the full-width boards at the bottom and the ripped, sawn edge facing up. The bottom edge of the lowest ' +
        `board sits ${c.mm(c.bottomTop)} mm below the lower end of the posts (the bottom batten and bottom board go there), and the ` +
        'top edge of the top board is flush with the upper end of the posts. Glue and pre-drill with a 3 mm bit, 2 × 4.5×50 ' +
        'into each board end on the outer half of the post so that the front wall screws fit beside them. Make the other end the same way.',
    },
    walls: {
      title: 'Fit the front and back walls',
      text: (c) =>
        `Stand the ends up and screw the front and back wall boards (${c.mm(c.L)} mm) to the corner posts so that each board end is ` +
        'flush with the outside of the end wall and the rows line up with the ends. Glue and drive 2 × 4.5×50 into each board end. ' +
        'Offset the screws by about 20 mm in height from the end wall screws so they do not hit each other in the post. ' +
        `Before the glue sets, check that the diagonals are equal, about ${c.mm(c.diagonal)} mm.`,
    },
    bottom: {
      title: 'Install the bottom',
      text: (c) =>
        `Glue the bottom battens (${c.mm(c.Li)} mm) to the inside of the front and back walls, flush with the bottom edge under the ` +
        `corner posts, and screw them through the wall with ${c.battenScrewsPerSide} 4.5×50 screws and through the end wall into the ` +
        `batten ends. Lay ${c.bottomRows} bottom boards (${c.mm(c.Wi)} mm) across the battens, tight together and under the corner posts, ` +
        `and fasten each board with 2 × 4×40 into each batten. The inside height of the chest is ${c.mm(c.innerHeight)} mm.`,
    },
    lid: {
      title: 'Assemble the lid',
      text: (c) =>
        `Lay ${c.lidRows} lid boards (${c.mm(c.lidLen)} mm) face down on a flat surface, tight together, with the ripped board at the ` +
        `front edge. The lid is ${c.mm(c.lidLen)} × ${c.mm(c.lidDepth)} mm: it overhangs the body by ${c.mm(c.overhang)} mm at the ends ` +
        `and front and is flush with the back wall. Mark the battens (${c.lidBattens} pcs, ${c.mm(c.lidBattenLen)} mm) centered across ` +
        `the lid so that the outer edge of the outer battens is ${c.mm(c.lidBattenInset)} mm from the lid ends` +
        (c.lidBattens > 2 ? ' and the third batten is in the middle' : '') +
        `. The battens clear the walls by ${c.mm(c.clearance)} mm: they keep the lid in place and let it close easily. ` +
        'Screw through each batten into every lid board with 2 × 4×40 (the screw goes 18 mm into the lid board and does not come through).',
    },
    hinges: {
      title: 'Hinges and lid stay',
      text: (c) =>
        `Place the lid and fit 2 hinges (60 mm) on the outside of the back wall, ${c.mm(c.hingeInset)} mm from the lid ends, with ` +
        'the pin at the joint between the lid and the back wall: the lower leaf on the top wall board, the upper leaf on the back ' +
        'edge of the lid. Pre-drill the screw holes with a 2 mm bit. Fit the lid stay inside one end following the manufacturer\'s ' +
        'instructions so the lid stays open and cannot fall. The lid stay is essential if children use the chest: otherwise the ' +
        'heavy lid can fall on fingers or heads. Do not fit a lock or latch if children use the chest.',
    },
    finish: {
      title: 'Surface finish',
      text: () =>
        'Sand the surfaces and round over all edges and corners, especially the lid edges (80 → 120 → 180 grit). ' +
        'Finish the wood with oil, wax or a water-based lacquer. For a toy chest, choose a finish suitable for toys ' +
        '(EN 71-3) and let it cure fully before use.',
    },
  },
};

export const STORAGE_CHEST_TEXTS: Record<Lang, StorageChestTexts> = { fi, en };
