import type { Lang } from '../i18n/lang';

// Työpenkin tekstit kielittäin. Laskenta on workbench.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface WorkbenchTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  L: number;
  D: number;
  H: number;
  legLen: number;
  /** Päätyortin ja poikittaisjohteen pituus. */
  endLen: number;
  topBoards: number;
  topWidth: number;
  topGap: number;
  crossN: number;
  crossPitch: number;
  shelfBoards: number;
  shelfGap: number;
  /** Ylemmän ja alemman johteen yläreuna lattiasta. */
  upperTop: number;
  lowerTop: number;
  /** Hyllylautojen yläpinta lattiasta. */
  shelfTop: number;
  /** Jalkojen ulkokylkien väli pituussuunnassa. */
  legSpan: number;
  diagonal: number;
  frameScrews: number;
  topScrews: number;
  shelfScrews: number;
}

type Text = (c: WorkbenchTextCtx) => string;

export interface WorkbenchTexts {
  name: string;
  description: string;
  params: { length: string; depth: string; height: string; heightHelp: string };
  parts: { leg: string; rail: string; endRail: string; crossRail: string; topBoard: string; shelfBoard: string };
  notes: { screw80: Text; screw50: Text; screw40: Text; glue: string };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    ends: { title: string; text: Text };
    rails: { title: string; text: Text };
    shelf: { title: string; text: Text };
    top: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: WorkbenchTexts = {
  name: 'Työpenkki',
  description:
    'Vahva työpenkki 48×98-puusta: kaksi jäykkää runkokehystä, lautataso päällä ja alahylly työkaluille. Mitoita pituus, syvyys ja työkorkeus omaan tilaan.',
  params: {
    length: 'Pituus',
    depth: 'Syvyys',
    height: 'Korkeus',
    heightHelp: 'Työtason korkeus lattiasta. Sopiva työkorkeus on usein rannekorkeus (n. 850–950 mm).',
  },
  parts: {
    leg: 'Jalka',
    rail: 'Pitkä johde',
    endRail: 'Päätyortti',
    crossRail: 'Poikittaisjohde',
    topBoard: 'Tasolauta',
    shelfBoard: 'Hyllylauta',
  },
  notes: {
    screw80: (c) => `Runko: johteet ja päätyortit jalkoihin 2 / liitos, poikittaisjohteet johteiden läpi (${c.frameScrews} kpl)`,
    screw50: (c) => `Tasolaudat johteisiin ja poikittaisjohteisiin: 1 / tuki (${c.topScrews} kpl)`,
    screw40: (c) => `Hyllylaudat alempiin johteisiin: 2 / pää (${c.shelfScrews} kpl)`,
    glue: 'Liimaa runkoliitokset ruuvauksen lisäksi (tarvittaessa)',
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×98-puusta 4 jalkaa ${c.mm(c.legLen)} mm, 4 pitkää johdetta ${c.mm(c.L)} mm, 4 päätyorttia ${c.mm(c.endLen)} mm ja ${c.crossN} poikittaisjohdetta ${c.mm(c.endLen)} mm. ` +
        `Sahaa 22×${c.topWidth}-laudasta ${c.topBoards} tasolautaa ${c.mm(c.L)} mm ja 22×95-laudasta ${c.shelfBoards} hyllylautaa ${c.mm(c.D)} mm. ` +
        'Merkitse katkaisut kulmaviivaimella: suorat päät pitävät penkin suorassa.',
    },
    mark: {
      title: 'Merkitse jalat',
      text: (c) =>
        `Aseta jalat vierekkäin alapäät tasan ja merkitse kaikkiin kerralla johteiden paikat lattiasta: ylemmän johteen yläreuna ${c.mm(c.upperTop)} mm (tasolaudat tulevat sen päälle, penkin korkeus ${c.mm(c.H)} mm) ` +
        `ja alemman johteen yläreuna ${c.mm(c.lowerTop)} mm. Hyllyn pinta jää ${c.mm(c.shelfTop)} mm:n korkeudelle. Jalkojen leveä puoli (98 mm) tulee syvyyssuuntaan.`,
    },
    ends: {
      title: 'Kokoa päädyt',
      text: (c) =>
        `Laita kaksi jalkaa lattialle rinnakkain niin, että niiden ulkopintojen väli on ${c.mm(c.D - 96)} mm, ja ruuvaa päätyortit jalkojen ulkokylkiin merkkien kohdalle: yläreuna merkin tasalla, ` +
        `2 × 5×80 jokaiseen jalkaan esiporattuna. Tee ylempi ja alempi päätyortti, ja toinen pääty samoin. Tarkista kulmaviivaimella, että päädyt ovat suorassa, ja liimaa tarvittaessa.`,
    },
    rails: {
      title: 'Yhdistä päädyt johteilla',
      text: (c) =>
        `Nosta päädyt pystyyn ${c.mm(c.legSpan)} mm:n päähän toisistaan (jalkojen ulkokyljet). Ruuvaa pitkät johteet syrjälleen jalkojen etu- ja takapintaan päätyorttien kanssa samalle korolle, ` +
        `johteen pää on päätyortin ulkopinnan tasalla (2 × 5×80 / liitos). Mittaa lävistäjät (n. ${c.mm(c.diagonal)} mm) yhtä pitkiksi ennen ruuvien kiristämistä. ` +
        `Ruuvaa ylempien johteiden väliin ${c.crossN} poikittaisjohdetta n. ${c.mm(c.crossPitch)} mm:n välein (2 × 5×80 johteen läpi kumpaankin päähän), jotta taso ei notku.`,
    },
    shelf: {
      title: 'Asenna alahylly',
      text: (c) =>
        `Ladu ${c.shelfBoards} hyllylautaa alempien pitkien johteiden päälle jalkojen väliin edestä taakse, laudan päät johteiden ulkopintojen tasalla. ` +
        `Aseta reunimmaiset laudat jalkoja vasten ja jaa loput tasaisesti: rako on n. ${c.mm(c.shelfGap)} mm. Ruuvaa jokainen lauta 2 × 4×40 kumpaankin johteeseen esiporattuna.`,
    },
    top: {
      title: 'Asenna taso',
      text: (c) =>
        `Ladu ${c.topBoards} tasolautaa pituussuunnassa ylempien johteiden, päätyorttien ja poikittaisjohteiden päälle: reunimmaiset laudat johteiden ulkopintojen tasalle ja päät penkin päätyjen tasalle. ` +
        `${c.topGap < 0.5 ? 'Laudat ovat tiiviisti vierekkäin.' : `Rako lautojen välissä on n. ${c.mm(c.topGap)} mm.`} Ruuvaa jokainen lauta jokaiseen tukeen 4,5×50-ruuvilla (upota kannat) ja tarkista vesivaa'alla, että taso on suorassa.`,
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja tason pinta (karkeus 80 → 120). Käsittele taso tarvittaessa kovalla öljyllä tai lakalla, joka kestää öljyjä ja liuottimia. ' +
        'Tarkista lopuksi, ettei penkki keikuta, ja kiilaa tai tasaa jalkojen alapäät tarvittaessa.',
    },
  },
};

const en: WorkbenchTexts = {
  name: 'Workbench',
  description:
    'A sturdy workbench of 48×98 timber: two stiff frames, a slatted board top and a lower shelf for tools. Set length, depth and working height to suit your space.',
  params: {
    length: 'Length',
    depth: 'Depth',
    height: 'Height',
    heightHelp: 'Worktop height from the floor. A good working height is often wrist height (about 850–950 mm).',
  },
  parts: {
    leg: 'Leg',
    rail: 'Long rail',
    endRail: 'End rail',
    crossRail: 'Cross rail',
    topBoard: 'Top board',
    shelfBoard: 'Shelf board',
  },
  notes: {
    screw80: (c) => `Frame: rails and end rails to legs, 2 per joint; cross rails through the long rails (${c.frameScrews} pcs)`,
    screw50: (c) => `Top boards to rails and cross rails: 1 per support (${c.topScrews} pcs)`,
    screw40: (c) => `Shelf boards to the lower rails: 2 per end (${c.shelfScrews} pcs)`,
    glue: 'Glue the frame joints in addition to screwing (optional)',
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×98, cut 4 legs at ${c.mm(c.legLen)} mm, 4 long rails at ${c.mm(c.L)} mm, 4 end rails at ${c.mm(c.endLen)} mm and ${c.crossN} cross rails at ${c.mm(c.endLen)} mm. ` +
        `From 22×${c.topWidth}, cut ${c.topBoards} top boards at ${c.mm(c.L)} mm, and from 22×95, ${c.shelfBoards} shelf boards at ${c.mm(c.D)} mm. ` +
        'Mark every crosscut with a try square: square ends keep the bench square.',
    },
    mark: {
      title: 'Mark the legs',
      text: (c) =>
        `Lay the legs side by side with the lower ends flush and mark the rail positions on all of them at once, measured from the floor: top edge of the upper rail ${c.mm(c.upperTop)} mm (the top boards go on it, bringing the bench to ${c.mm(c.H)} mm) ` +
        `and top edge of the lower rail ${c.mm(c.lowerTop)} mm. The shelf surface ends up ${c.mm(c.shelfTop)} mm from the floor. The wide face (98 mm) of the legs runs front to back.`,
    },
    ends: {
      title: 'Assemble the end frames',
      text: (c) =>
        `Lay two legs on the floor in parallel with their outer faces ${c.mm(c.D - 96)} mm apart, and screw the end rails to the outer sides of the legs on the marks: top edge on the mark, ` +
        `2 × 5×80 into each leg, pre-drilled. Fit both the upper and the lower end rail, then build the other end the same way. Check with a try square that the ends are square, and glue if you like.`,
    },
    rails: {
      title: 'Join the end frames with rails',
      text: (c) =>
        `Stand the end frames up ${c.mm(c.legSpan)} mm apart (outer sides of the legs). Screw the long rails on edge to the front and back faces of the legs at the same height as the end rails, ` +
        `with the rail ends flush with the outer faces of the end rails (2 × 5×80 per joint). Make the diagonals (about ${c.mm(c.diagonal)} mm) equal before tightening. ` +
        `Fit ${c.crossN} cross rails between the upper rails about ${c.mm(c.crossPitch)} mm apart (2 × 5×80 through the long rail into each end) so the top does not sag.`,
    },
    shelf: {
      title: 'Install the lower shelf',
      text: (c) =>
        `Lay ${c.shelfBoards} shelf boards across the lower long rails between the legs, front to back, with the board ends flush with the outer faces of the rails. ` +
        `Place the outermost boards against the legs and space the rest evenly: the gap is about ${c.mm(c.shelfGap)} mm. Fasten each board with 2 × 4×40 into each rail, pre-drilled.`,
    },
    top: {
      title: 'Fit the top',
      text: (c) =>
        `Lay ${c.topBoards} top boards lengthwise over the upper rails, end rails and cross rails: outermost boards flush with the outer faces of the rails and the ends flush with the ends of the bench. ` +
        `${c.topGap < 0.5 ? 'The boards sit tight against each other.' : `The gap between boards is about ${c.mm(c.topGap)} mm.`} Fasten each board to every support with a 4.5×50 screw (countersink the heads) and check with a spirit level that the top is level.`,
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and the top (80 → 120 grit). Treat the top with hard-wax oil or a varnish that resists oils and solvents if you like. ' +
        'Finally check the bench does not rock, and shim or level the lower ends of the legs if needed.',
    },
  },
};

export const WORKBENCH_TEXTS: Record<Lang, WorkbenchTexts> = { fi, en };
