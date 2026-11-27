import type { Lang } from '../i18n/lang';

// Puupöydän tekstit kielittäin. Laskenta on table.ts:ssä; tänne tulevat vain valmiiksi lasketut
// luvut (TableTextCtx), joten mitat eivät voi muuttua kielen mukana.

/** Vaihe- ja huomautusteksteihin sijoitettavat, jo lasketut arvot (mm). */
export interface TableTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  W: number;
  H: number;
  Lf: number;
  Wf: number;
  legLen: number;
  longApronLen: number;
  shortApronLen: number;
  crossbars: number;
  supportSpacing: number;
  maxSupportSpan: number;
  diagonal: number;
  hasShelf: boolean;
  railLen: number;
  shelfRailBottom: number;
  shelfBoards: number;
  shelfBoardLen: number;
  shelfGap: number;
  topCount: number;
  ripped: boolean;
  edgeWidth: number;
  gap: number;
  overhang: number;
  requestedOverhang: number;
  overhangLimited: boolean;
  minEdgeSupport: number;
  topScrews: number;
  shelfScrews: number;
}

type Text = (c: TableTextCtx) => string;

export interface TableTexts {
  name: string;
  description: string;
  params: {
    length: string;
    width: string;
    height: string;
    overhang: string;
    overhangHelp: string;
    shelf: string;
    shelfHelp: string;
  };
  parts: {
    apronLong: string;
    apronShort: string;
    crossbar: string;
    leg: string;
    topBoard: string;
    /** Halkaistu reunalauta; `width` on jo muotoiltu luku. */
    topEdge: (width: string) => string;
    shelfRail: string;
    shelfBoard: string;
  };
  notes: { screw120: Text; screw80: Text; screw45: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    frame: { title: string; text: Text };
    legs: { title: string; text: Text };
    shelf: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: TableTexts = {
  name: 'Puupöytä',
  description: 'Tukeva peruspöytä: 48×98-runko ja -jalat, 22×120-lautakansi. Valinnaisena alahylly.',
  params: {
    length: 'Pituus',
    width: 'Leveys',
    height: 'Korkeus',
    overhang: 'Kannen ylitys',
    overhangHelp: 'Kuinka paljon kansi ulottuu rungon ulkopuolelle joka sivulla.',
    shelf: 'Alahylly',
    shelfHelp: '1 = lisää rimahylly jalkojen väliin lähelle lattiaa.',
  },
  parts: {
    apronLong: 'Pitkä sivupuu',
    apronShort: 'Päätypuu',
    crossbar: 'Välijuoksu',
    leg: 'Jalka',
    topBoard: 'Kansilauta',
    topEdge: (w) => `Kansilauta, reuna (halkaistu ${w} mm leveäksi)`,
    shelfRail: 'Hyllyjuoksu',
    shelfBoard: 'Hyllyrima',
  },
  notes: {
    screw120: (c) =>
      'Runko: 2 / nurkka pitkän sivupuun läpi päätypuuhun' +
      (c.crossbars > 0 ? ', 2 / välijuoksun pää' : '') +
      '; jalat: 2 / jalka pitkän sivupuun läpi',
    screw80: (c) => 'Jalat: 2 / jalka päätypuun läpi' + (c.hasShelf ? '; hyllyjuoksut: 2 / jalka' : ''),
    screw45: (c) =>
      `Kansi: 2 ruuvia / lauta jokaiseen tukeen (${c.topScrews} kpl)` +
      (c.hasShelf ? `; hyllyrimat: 2 / pää (${c.shelfScrews} kpl)` : ''),
    glue: 'Rungon nurkat ja jalkojen liitokset',
  },
  steps: {
    cut: {
      title: 'Sahaa osat mittaan',
      text: (c) => {
        const list = [
          `4 jalkaa ${c.mm(c.legLen)} mm`,
          `2 pitkää sivupuuta ${c.mm(c.longApronLen)} mm`,
          `${2 + c.crossbars} kpl ${c.mm(c.shortApronLen)} mm (päätypuut${c.crossbars > 0 ? ' ja välijuoksut' : ''})`,
          ...(c.hasShelf ? [`2 hyllyjuoksua ${c.mm(c.railLen)} mm`] : []),
        ].join(', ');
        return (
          `Sahaa 48×98-puusta: ${list}. ` +
          `Sahaa 22×120-laudasta ${c.topCount} kansilautaa ${c.mm(c.L)} mm` +
          (c.hasShelf ? ` ja ${c.shelfBoards} hyllyrimaa ${c.mm(c.shelfBoardLen)} mm` : '') +
          '. Merkitse katkaisukohdat kulmaviivaimella, jotta päät ovat suorassa – suorat päät tekevät rungosta suorakulmaisen.'
        );
      },
    },
    frame: {
      title: 'Kokoa runko',
      text: (c) =>
        `Aseta päätypuut (${c.mm(c.shortApronLen)} mm) pitkien sivupuiden (${c.mm(c.longApronLen)} mm) väliin niin, että ` +
        `päätypuun ulkopinta on tasan sivupuun pään kanssa. Runko on ulkomitoiltaan ${c.mm(c.Lf)} × ${c.mm(c.Wf)} mm. ` +
        `Liimaa ja ruuvaa jokainen nurkka kahdella 6×120-ruuvilla sivupuun läpi. ` +
        (c.crossbars > 0
          ? `Lisää ${c.crossbars} välijuoksu${c.crossbars > 1 ? 'a' : ''} ${c.mm(c.supportSpacing)} mm välein (keskeltä keskelle päätypuusta), jotta kansilaudoilla on tuki enintään ${c.mm(c.maxSupportSpan)} mm välein. `
          : '') +
        `Tarkista suorakulmaisuus: lävistäjien pitää olla yhtä pitkät, n. ${c.mm(c.diagonal)} mm.`,
    },
    legs: {
      title: 'Kiinnitä jalat',
      text: (c) =>
        `Käännä runko ylösalaisin tasaiselle lattialle. Aseta jalat (${c.mm(c.legLen)} mm) rungon sisänurkkiin ` +
        `niin, että jalan 98 mm leveä kylki on päätypuuta vasten, kapea 48 mm syrjä pitkää sivupuuta vasten ` +
        `ja jalan pää on tasan rungon yläreunan kanssa. ` +
        `Purista paikalleen, liimaa ja ruuvaa jokaiseen jalkaan: 2 × 6×120 pitkän sivupuun läpi jalan kapeaan syrjään ` +
        `(ruuvi menee jalan 98 mm leveyden suuntaan) ja 2 × 5×80 päätypuun läpi jalan leveään kylkeen ` +
        `(lyhyempi ruuvi, koska jalkaa on tässä suunnassa vain 48 mm – 6×120 tulisi läpi). ` +
        `Tarkista kulmaviivaimella, että jalat ovat pystysuorassa.`,
    },
    shelf: {
      title: 'Rakenna alahylly',
      text: (c) =>
        `Merkitse jalkojen sisäpintaan korko ${c.mm(c.shelfRailBottom)} mm lattiasta. Ruuvaa hyllyjuoksut ` +
        `(${c.mm(c.railLen)} mm) pöydän päätyjen jalkaparien sisäpintaan niin, että juoksun alareuna on merkin kohdalla: liima ja 2 × 5×80 jokaiseen jalkaan. ` +
        `Aseta ${c.shelfBoards} hyllyrimaa (${c.mm(c.shelfBoardLen)} mm) pituussuunnassa juoksujen päälle tasavälein, väli n. ${c.mm(c.shelfGap)} mm, ` +
        `ja ruuvaa kumpikin pää kahdella 4,5×50-ruuvilla.`,
    },
    top: {
      title: 'Asenna kansi',
      text: (c) =>
        `Käännä pöytä jaloilleen. ` +
        (c.overhangLimited
          ? `Huom: kannen ylitys on rajattu ${c.mm(c.overhang)} mm:iin (pyydetty ${c.mm(c.requestedOverhang)} mm), jotta reunalauta saa vähintään ${c.mm(c.minEdgeSupport)} mm tuen rungosta. `
          : '') +
        (c.ripped
          ? `Halkaise kaksi kansilautaa pyörösahalla ${c.mm(c.edgeWidth)} mm leveiksi reunalaudoiksi (sahattu syrjä rungon puolelle). `
          : '') +
        `Asettele ${c.topCount} kansilautaa rungon päälle pöydän pituussuunnassa niin, että kansi ylittää rungon ${c.mm(c.overhang)} mm joka sivulta ` +
        `ja lautojen väli on ${c.mm(c.gap)} mm (käytä välikepalaa). Kannen koko on ${c.mm(c.L)} × ${c.mm(c.W)} mm. ` +
        `Esiporaa ja ruuvaa jokainen lauta kahdella 4,5×50-ruuvilla jokaiseen tukeen (päätypuut${c.crossbars > 0 ? ' ja välijuoksut' : ''}), yhteensä ${c.topScrews} ruuvia.`,
    },
    finish: {
      title: 'Viimeistele',
      text: (c) =>
        `Hio kannen pinta ja pyöristä terävät reunat ja nurkat (karkeus 80 → 120). ` +
        `Tarkista, että pöydän korkeus on ${c.mm(c.H)} mm ja ettei se keiku – tarvittaessa lyhennä pisintä jalkaa. ` +
        `Suojaa puu öljyllä tai lakalla, ulkokäytössä ulkopuun suoja-aineella.`,
    },
  },
};

const en: TableTexts = {
  name: 'Wooden table',
  description: 'A sturdy basic table: 48×98 apron frame and legs, 22×120 board top. Optional lower shelf.',
  params: {
    length: 'Length',
    width: 'Width',
    height: 'Height',
    overhang: 'Top overhang',
    overhangHelp: 'How far the top extends past the apron frame on every side.',
    shelf: 'Lower shelf',
    shelfHelp: '1 = add a slatted shelf between the legs near the floor.',
  },
  parts: {
    apronLong: 'Long apron',
    apronShort: 'End apron',
    crossbar: 'Cross rail',
    leg: 'Leg',
    topBoard: 'Top board',
    topEdge: (w) => `Top board, edge (ripped to ${w} mm wide)`,
    shelfRail: 'Shelf rail',
    shelfBoard: 'Shelf slat',
  },
  notes: {
    screw120: (c) =>
      'Frame: 2 per corner through the long apron into the end apron' +
      (c.crossbars > 0 ? ', 2 per cross rail end' : '') +
      '; legs: 2 per leg through the long apron',
    screw80: (c) => 'Legs: 2 per leg through the end apron' + (c.hasShelf ? '; shelf rails: 2 per leg' : ''),
    screw45: (c) =>
      `Top: 2 screws per board at every support (${c.topScrews} pcs)` +
      (c.hasShelf ? `; shelf slats: 2 per end (${c.shelfScrews} pcs)` : ''),
    glue: 'Frame corners and leg joints',
  },
  steps: {
    cut: {
      title: 'Cut the parts to length',
      text: (c) => {
        const list = [
          `4 legs at ${c.mm(c.legLen)} mm`,
          `2 long aprons at ${c.mm(c.longApronLen)} mm`,
          `${2 + c.crossbars} pieces at ${c.mm(c.shortApronLen)} mm (end aprons${c.crossbars > 0 ? ' and cross rails' : ''})`,
          ...(c.hasShelf ? [`2 shelf rails at ${c.mm(c.railLen)} mm`] : []),
        ].join(', ');
        return (
          `From 48×98 lumber, cut: ${list}. ` +
          `From 22×120 boards, cut ${c.topCount} top boards at ${c.mm(c.L)} mm` +
          (c.hasShelf ? ` and ${c.shelfBoards} shelf slats at ${c.mm(c.shelfBoardLen)} mm` : '') +
          '. Mark every crosscut with a try square so the ends are square – square ends give you a square frame.'
        );
      },
    },
    frame: {
      title: 'Assemble the frame',
      text: (c) =>
        `Fit the end aprons (${c.mm(c.shortApronLen)} mm) between the long aprons (${c.mm(c.longApronLen)} mm) so that ` +
        `the outer face of each end apron is flush with the end of the long apron. The frame measures ${c.mm(c.Lf)} × ${c.mm(c.Wf)} mm outside. ` +
        `Glue and screw each corner with two 6×120 screws through the long apron. ` +
        (c.crossbars > 0
          ? `Add ${c.crossbars} cross rail${c.crossbars > 1 ? 's' : ''} spaced ${c.mm(c.supportSpacing)} mm apart (center to center from the end apron), so the top boards are supported at least every ${c.mm(c.maxSupportSpan)} mm. `
          : '') +
        `Check for square: the diagonals must be equal, about ${c.mm(c.diagonal)} mm.`,
    },
    legs: {
      title: 'Attach the legs',
      text: (c) =>
        `Turn the frame upside down on a flat floor. Place the legs (${c.mm(c.legLen)} mm) in the inside corners of the frame ` +
        `so that the 98 mm wide face of the leg is against the end apron, the narrow 48 mm edge is against the long apron ` +
        `and the end of the leg is flush with the top edge of the frame. ` +
        `Clamp in place, glue and drive into each leg: 2 × 6×120 through the long apron into the narrow edge of the leg ` +
        `(the screw runs along the 98 mm width of the leg) and 2 × 5×80 through the end apron into the wide face of the leg ` +
        `(a shorter screw, because the leg is only 48 mm thick in this direction – a 6×120 would go right through). ` +
        `Check with a try square that the legs are plumb.`,
    },
    shelf: {
      title: 'Build the lower shelf',
      text: (c) =>
        `Mark a line ${c.mm(c.shelfRailBottom)} mm above the floor on the inside faces of the legs. Screw the shelf rails ` +
        `(${c.mm(c.railLen)} mm) to the inside faces of the leg pairs at each end of the table with the bottom edge of the rail on the mark: glue and 2 × 5×80 into each leg. ` +
        `Lay ${c.shelfBoards} shelf slats (${c.mm(c.shelfBoardLen)} mm) lengthwise across the rails, evenly spaced about ${c.mm(c.shelfGap)} mm apart, ` +
        `and fasten each end with two 4.5×50 screws.`,
    },
    top: {
      title: 'Install the top',
      text: (c) =>
        `Turn the table onto its legs. ` +
        (c.overhangLimited
          ? `Note: the top overhang is limited to ${c.mm(c.overhang)} mm (requested ${c.mm(c.requestedOverhang)} mm) so the edge board rests at least ${c.mm(c.minEdgeSupport)} mm on the frame. `
          : '') +
        (c.ripped
          ? `Rip two top boards to ${c.mm(c.edgeWidth)} mm wide edge boards with a circular saw (sawn edge facing the frame). `
          : '') +
        `Lay out ${c.topCount} top boards on the frame along the length of the table so that the top overhangs the frame by ${c.mm(c.overhang)} mm on every side ` +
        `and the gap between boards is ${c.mm(c.gap)} mm (use a spacer). The top measures ${c.mm(c.L)} × ${c.mm(c.W)} mm. ` +
        `Pre-drill and fasten each board with two 4.5×50 screws at every support (end aprons${c.crossbars > 0 ? ' and cross rails' : ''}), ${c.topScrews} screws in total.`,
    },
    finish: {
      title: 'Finish',
      text: (c) =>
        `Sand the top and round over sharp edges and corners (80 → 120 grit). ` +
        `Check that the table is ${c.mm(c.H)} mm high and does not rock – trim the longest leg if needed. ` +
        `Protect the wood with oil or varnish; for outdoor use, apply an exterior wood finish.`,
    },
  },
};

export const TABLE_TEXTS: Record<Lang, TableTexts> = { fi, en };
