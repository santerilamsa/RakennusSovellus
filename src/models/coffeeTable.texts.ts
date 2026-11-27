import type { Lang } from '../i18n/lang';

// Sohvapöydän tekstit kielittäin. Laskenta on coffeeTable.ts:ssä; tänne tulevat vain valmiiksi
// lasketut luvut (CoffeeTableTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface CoffeeTableTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 000", en "1,000". */
  mm: (v: number) => string;
  L: number;
  W: number;
  H: number;
  Lf: number;
  Wf: number;
  legLen: number;
  legSize: number;
  longApronLen: number;
  endApronLen: number;
  crossbars: number;
  supportSpacing: number;
  maxSupportSpan: number;
  diagonal: number;
  hasShelf: boolean;
  railLen: number;
  shelfRailBottom: number;
  slats: number;
  slatLen: number;
  slatGap: number;
  /** Kansilaudan profiili, esim. "22×145". */
  topProfile: string;
  topCount: number;
  ripped: boolean;
  edgeWidth: number;
  gap: number;
  overhang: number;
  topScrews: number;
  edgeScrews: number;
  slatScrews: number;
}

type Text = (c: CoffeeTableTextCtx) => string;

export interface CoffeeTableTexts {
  name: string;
  description: string;
  params: { length: string; width: string; height: string; shelf: string; shelfHelp: string };
  parts: {
    apronLong: string;
    apronEnd: string;
    crossbar: string;
    leg: string;
    topBoard: string;
    /** Halkaistu reunalauta; `width` on jo muotoiltu luku. */
    topEdge: (width: string) => string;
    shelfRail: string;
    shelfSlat: string;
  };
  notes: { screw45: Text; screw40: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    frame: { title: string; text: Text };
    legs: { title: string; text: Text };
    shelf: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: CoffeeTableTexts = {
  name: 'Sohvapöytä',
  description: 'Matala ja kevyt sohvapöytä: 22×95-laudoista runko, siistit jalat ja lautakansi. Valinnaisena lehtihylly.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Korkeus',
    shelf: 'Alataso',
    shelfHelp: '1 = lisää lehtihylly jalkojen väliin lähelle lattiaa.',
  },
  parts: {
    apronLong: 'Pitkä sivulauta',
    apronEnd: 'Päätylauta',
    crossbar: 'Välijuoksu',
    leg: 'Jalka',
    topBoard: 'Kansilauta',
    topEdge: (w) => `Kansilauta, reuna (halkaistu ${w} mm leveäksi)`,
    shelfRail: 'Alatason juoksu',
    shelfSlat: 'Alatason rima',
  },
  notes: {
    screw45: (c) =>
      'Runko: 2 / nurkka' +
      (c.crossbars > 0 ? ', 2 / välijuoksun pää' : '') +
      '; jalat: 4 / jalka' +
      (c.hasShelf ? '; alatason juoksut: 2 / jalka' : '') +
      `; kansi: ${c.topScrews + c.edgeScrews} kpl`,
    screw40: (c) => `Alatason rimat: 2 / pää (${c.slatScrews} kpl)`,
    glue: 'Rungon nurkat ja jalkojen liitokset',
  },
  steps: {
    cut: {
      title: 'Sahaa osat mittaan',
      text: (c) => {
        const frame = [
          `2 pitkää sivulautaa ${c.mm(c.longApronLen)} mm`,
          `${2 + c.crossbars} kpl ${c.mm(c.endApronLen)} mm (päätylaudat${c.crossbars > 0 ? ' ja välijuoksu' : ''})`,
          ...(c.hasShelf ? [`${c.slats} alatason rimaa ${c.mm(c.slatLen)} mm`] : []),
        ].join(', ');
        return (
          `Sahaa ${c.legSize}×${c.legSize}-puusta 4 jalkaa ${c.mm(c.legLen)} mm. ` +
          `Sahaa 22×95-laudasta ${frame}. ` +
          (c.hasShelf ? `Sahaa 22×45-rimasta 2 alatason juoksua ${c.mm(c.railLen)} mm. ` : '') +
          `Sahaa ${c.topProfile}-laudasta ${c.topCount} kansilautaa ${c.mm(c.L)} mm. ` +
          'Merkitse katkaisukohdat kulmaviivaimella, jotta päät ovat suorassa.'
        );
      },
    },
    frame: {
      title: 'Kokoa runko',
      text: (c) =>
        `Aseta päätylaudat (${c.mm(c.endApronLen)} mm) syrjälleen pitkien sivulautojen (${c.mm(c.longApronLen)} mm) väliin niin, ` +
        `että päätylaudan ulkopinta on tasan sivulaudan pään kanssa. Runko on ulkomitoiltaan ${c.mm(c.Lf)} × ${c.mm(c.Wf)} mm. ` +
        `Esiporaa, liimaa ja ruuvaa jokainen nurkka kahdella 4,5×50-ruuvilla sivulaudan läpi. ` +
        (c.crossbars > 0
          ? `Lisää välijuoksu keskelle (${c.mm(c.supportSpacing)} mm päätylaudasta keskeltä keskelle), jotta kansilaudoilla on tuki enintään ${c.mm(c.maxSupportSpan)} mm välein. `
          : '') +
        `Tarkista suorakulmaisuus: lävistäjien pitää olla yhtä pitkät, n. ${c.mm(c.diagonal)} mm.`,
    },
    legs: {
      title: 'Kiinnitä jalat',
      text: (c) =>
        `Käännä runko ylösalaisin tasaiselle alustalle. Aseta jalat (${c.mm(c.legLen)} mm) rungon sisänurkkiin niin, ` +
        `että jalka on sekä sivulautaa että päätylautaa vasten ja jalan pää on tasan rungon yläreunan kanssa. ` +
        `Purista paikalleen, liimaa ja ruuvaa jokaiseen jalkaan 2 × 4,5×50 sivulaudan läpi ja 2 × 4,5×50 päätylaudan läpi. ` +
        `Porrasta ruuvien korot (esim. 25 ja 70 mm yhdeltä sivulta, 45 ja 85 mm toiselta), jotta ruuvit eivät osu toisiinsa jalan sisällä. ` +
        `Ruuvi menee jalkaan 28 mm, ja jalkaa on ${c.mm(c.legSize)} mm, joten kärki ei tule läpi. Tarkista, että jalat ovat pystysuorassa.`,
    },
    shelf: {
      title: 'Rakenna alataso',
      text: (c) =>
        `Merkitse jalkojen sisäpintaan korko ${c.mm(c.shelfRailBottom)} mm lattiasta. Ruuvaa alatason juoksut (${c.mm(c.railLen)} mm) syrjälleen ` +
        `pöydän päätyjen jalkaparien sisäpintaan alareuna merkin kohdalla: liima ja 2 × 4,5×50 jokaiseen jalkaan. ` +
        `Aseta ${c.slats} rimaa (${c.mm(c.slatLen)} mm) pituussuunnassa juoksujen päälle jalkojen väliin tasavälein, väli n. ${c.mm(c.slatGap)} mm, ` +
        `ja ruuvaa kumpikin pää kahdella 4×40-ruuvilla. Alataso sopii lehdille ja kaukosäätimille.`,
    },
    top: {
      title: 'Asenna kansi',
      text: (c) =>
        `Käännä pöytä jaloilleen. ` +
        (c.ripped
          ? `Halkaise kaksi kansilautaa ${c.mm(c.edgeWidth)} mm leveiksi reunalaudoiksi (sahattu syrjä rungon puolelle, tehdasreuna ulos). `
          : `Kansi tehdään kokonaisista laudoista, halkaisua ei tarvita. `) +
        `Asettele ${c.topCount} kansilautaa (${c.topProfile}) rungon päälle pöydän pituussuunnassa niin, että kansi ylittää rungon ${c.mm(c.overhang)} mm joka sivulta ` +
        `ja lautojen väli on ${c.mm(c.gap)} mm (käytä välikepalaa). Kannen koko on ${c.mm(c.L)} × ${c.mm(c.W)} mm. ` +
        `Reunalauta peittää koko sivulaudan ja ulottuu ${c.mm(c.edgeWidth - c.overhang - 22)} mm sen sisäpuolelle. ` +
        `Esiporaa ja ruuvaa jokainen lauta kahdella 4,5×50-ruuvilla päätylautoihin${c.crossbars > 0 ? ' ja välijuoksuun' : ''} (${c.topScrews} ruuvia)` +
        (c.edgeScrews > 0 ? ` ja reunalaudat lisäksi pitkiin sivulautoihin (${c.edgeScrews} ruuvia).` : '.'),
    },
    finish: {
      title: 'Viimeistele',
      text: (c) =>
        `Hio kansi ja pyöristä reunat ja nurkat (karkeus 80 → 120 → 180). ` +
        `Tarkista, että pöytä on ${c.mm(c.H)} mm korkea eikä keiku – tarvittaessa lyhennä pisintä jalkaa. ` +
        `Käsittele puu huonekaluöljyllä tai lakalla, ja kiinnitä jalkoihin huopatassut lattian suojaksi.`,
    },
  },
};

const en: CoffeeTableTexts = {
  name: 'Coffee table',
  description: 'A low, light coffee table: 22×95 board frame, slim legs and a board top. Optional magazine shelf.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Height',
    shelf: 'Lower shelf',
    shelfHelp: '1 = add a magazine shelf between the legs near the floor.',
  },
  parts: {
    apronLong: 'Long apron',
    apronEnd: 'End apron',
    crossbar: 'Cross rail',
    leg: 'Leg',
    topBoard: 'Top board',
    topEdge: (w) => `Top board, edge (ripped to ${w} mm wide)`,
    shelfRail: 'Shelf rail',
    shelfSlat: 'Shelf slat',
  },
  notes: {
    screw45: (c) =>
      'Frame: 2 per corner' +
      (c.crossbars > 0 ? ', 2 per cross rail end' : '') +
      '; legs: 4 per leg' +
      (c.hasShelf ? '; shelf rails: 2 per leg' : '') +
      `; top: ${c.topScrews + c.edgeScrews} pcs`,
    screw40: (c) => `Shelf slats: 2 per end (${c.slatScrews} pcs)`,
    glue: 'Frame corners and leg joints',
  },
  steps: {
    cut: {
      title: 'Cut the parts to length',
      text: (c) => {
        const frame = [
          `2 long aprons at ${c.mm(c.longApronLen)} mm`,
          `${2 + c.crossbars} pieces at ${c.mm(c.endApronLen)} mm (end aprons${c.crossbars > 0 ? ' and cross rail' : ''})`,
          ...(c.hasShelf ? [`${c.slats} shelf slats at ${c.mm(c.slatLen)} mm`] : []),
        ].join(', ');
        return (
          `From ${c.legSize}×${c.legSize} lumber, cut 4 legs at ${c.mm(c.legLen)} mm. ` +
          `From 22×95 boards, cut ${frame}. ` +
          (c.hasShelf ? `From 22×45 strips, cut 2 shelf rails at ${c.mm(c.railLen)} mm. ` : '') +
          `From ${c.topProfile} boards, cut ${c.topCount} top boards at ${c.mm(c.L)} mm. ` +
          'Mark every crosscut with a try square so the ends are square.'
        );
      },
    },
    frame: {
      title: 'Assemble the frame',
      text: (c) =>
        `Stand the end aprons (${c.mm(c.endApronLen)} mm) on edge between the long aprons (${c.mm(c.longApronLen)} mm) so that ` +
        `the outer face of each end apron is flush with the end of the long apron. The frame measures ${c.mm(c.Lf)} × ${c.mm(c.Wf)} mm outside. ` +
        `Pre-drill, glue and fasten each corner with two 4.5×50 screws through the long apron. ` +
        (c.crossbars > 0
          ? `Add a cross rail in the middle (${c.mm(c.supportSpacing)} mm from the end apron, center to center), so the top boards are supported at least every ${c.mm(c.maxSupportSpan)} mm. `
          : '') +
        `Check for square: the diagonals must be equal, about ${c.mm(c.diagonal)} mm.`,
    },
    legs: {
      title: 'Attach the legs',
      text: (c) =>
        `Turn the frame upside down on a flat surface. Place the legs (${c.mm(c.legLen)} mm) in the inside corners of the frame ` +
        `so that each leg is against both the long apron and the end apron and its end is flush with the top edge of the frame. ` +
        `Clamp in place, glue and drive 2 × 4.5×50 through the long apron and 2 × 4.5×50 through the end apron into each leg. ` +
        `Stagger the screw heights (e.g. 25 and 70 mm on one side, 45 and 85 mm on the other) so the screws do not hit each other inside the leg. ` +
        `Each screw goes 28 mm into the leg, which is ${c.mm(c.legSize)} mm thick, so the tip does not come through. Check that the legs are plumb.`,
    },
    shelf: {
      title: 'Build the lower shelf',
      text: (c) =>
        `Mark a line ${c.mm(c.shelfRailBottom)} mm above the floor on the inside faces of the legs. Screw the shelf rails (${c.mm(c.railLen)} mm) on edge ` +
        `to the inside faces of the leg pairs at each end of the table with the bottom edge on the mark: glue and 2 × 4.5×50 into each leg. ` +
        `Lay ${c.slats} slats (${c.mm(c.slatLen)} mm) lengthwise across the rails between the legs, evenly spaced about ${c.mm(c.slatGap)} mm apart, ` +
        `and fasten each end with two 4×40 screws. The shelf holds magazines and remote controls.`,
    },
    top: {
      title: 'Install the top',
      text: (c) =>
        `Turn the table onto its legs. ` +
        (c.ripped
          ? `Rip two top boards to ${c.mm(c.edgeWidth)} mm wide edge boards (sawn edge facing the frame, factory edge out). `
          : `The top is made of full-width boards, no ripping needed. `) +
        `Lay out ${c.topCount} top boards (${c.topProfile}) on the frame along the length of the table so that the top overhangs the frame by ${c.mm(c.overhang)} mm on every side ` +
        `and the gap between boards is ${c.mm(c.gap)} mm (use a spacer). The top measures ${c.mm(c.L)} × ${c.mm(c.W)} mm. ` +
        `The edge board covers the whole long apron and reaches ${c.mm(c.edgeWidth - c.overhang - 22)} mm inside it. ` +
        `Pre-drill and fasten each board with two 4.5×50 screws into the end aprons${c.crossbars > 0 ? ' and the cross rail' : ''} (${c.topScrews} screws)` +
        (c.edgeScrews > 0 ? ` and the edge boards also into the long aprons (${c.edgeScrews} screws).` : '.'),
    },
    finish: {
      title: 'Finish',
      text: (c) =>
        `Sand the top and round over the edges and corners (80 → 120 → 180 grit). ` +
        `Check that the table is ${c.mm(c.H)} mm high and does not rock – trim the longest leg if needed. ` +
        `Treat the wood with furniture oil or varnish, and add felt pads to the legs to protect the floor.`,
    },
  },
};

export const COFFEE_TABLE_TEXTS: Record<Lang, CoffeeTableTexts> = { fi, en };
