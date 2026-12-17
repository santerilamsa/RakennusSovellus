import type { Lang } from '../i18n/lang';

// Sahapukin tekstit kielittäin. Laskenta on sawhorse.ts:ssä; tänne tulevat vain valmiiksi lasketut luvut.

export interface SawhorseTextCtx {
  /** Mitta tekstiin kielen mukaan muotoiltuna ilman yksikköä: fi "1 600", en "1,600". */
  mm: (v: number) => string;
  W: number;
  H: number;
  /** Jalkapalkin pituus eli kannan syvyys. */
  F: number;
  count: number;
  /** Jalan leveys X-suunnassa. */
  legInset: number;
  braceBottom: number;
  beamTop: number;
  footScrews: number;
  braceScrews: number;
  diagonal: number;
  pairGap: number;
}

type Text = (c: SawhorseTextCtx) => string;

export interface SawhorseTexts {
  name: string;
  description: string;
  params: { height: string; width: string; count: string; countHelp: string };
  parts: { beam: string; leg: string; foot: string; brace: string };
  notes: { screw80: Text; screw50: Text };
  steps: {
    cut: { title: string; text: Text };
    mark: { title: string; text: Text };
    legs: { title: string; text: Text };
    feet: { title: string; text: Text };
    braces: { title: string; text: Text };
    finish: { title: string; text: Text };
  };
}

const fi: SawhorseTexts = {
  name: 'Sahapukki',
  description:
    'Tukeva sahapukki 48×98-puusta, yksittäin tai parina. Leveät jalkapalkit lattialla pitävät pukin vakaana, ja tukilaudat jäykistävät sen. Sopii sahaamiseen, maalaukseen ja tasoksi levyille.',
  params: {
    height: 'Korkeus',
    width: 'Leveys',
    count: 'Pukkeja',
    countHelp: 'Pukkien määrä: pari (2) on tavallisin, koska pitkä lauta tarvitsee kaksi tukea.',
  },
  parts: {
    beam: 'Rimpi',
    leg: 'Jalka',
    foot: 'Jalkapalkki',
    brace: 'Tukilauta',
  },
  notes: {
    screw80: (c) => `Jalat rimpeen ja jalkapalkit jalkoihin: 2 / liitos (${c.footScrews} kpl)`,
    screw50: (c) => `Tukilaudat jalkoihin: 2 / liitos (${c.braceScrews} kpl)`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×98-puusta ${c.count > 1 ? `${c.count} rimpeä` : 'rimpi'} ${c.mm(c.W)} mm, ${4 * c.count} jalkaa ${c.mm(c.H)} mm ja ${2 * c.count} jalkapalkkia ${c.mm(c.F)} mm. ` +
        `Sahaa 22×95-laudasta ${2 * c.count} tukilautaa ${c.mm(c.W)} mm. Merkitse katkaisut kulmaviivaimella: suorat päät pitävät pukin suorassa.`,
    },
    mark: {
      title: 'Merkitse jalkojen paikat',
      text: (c) =>
        `Merkitse rimmen etu- ja takakylkeen jalkojen paikat: jalat tulevat rimmen päiden kohdalle ${c.mm(c.legInset)} mm:n levyisinä, ulkoreuna rimmen pään tasalla ja yläpää rimmen yläpinnan tasalla. ` +
        'Piirrä viivat kulmaviivaimella molemmille kyljille, jotta etu- ja takajalat osuvat täsmälleen vastakkain.',
    },
    legs: {
      title: 'Kiinnitä jalat rimpeen',
      text: () =>
        `Aseta rimpi syrjälleen ja asemoi jalat rimmen kyljille merkkien mukaan: jalan yläpää on rimmen yläpinnan tasalla ja leveä puoli (98 mm) rimmen pituussuuntaan. ` +
        `Esiporaa ja ruuvaa jokainen jalka rimpeen 2 × 5×80 (ruuvit rimmen läpi jalkaan). Tarkista kulmaviivaimella, että jalat ovat suorassa kulmassa rimpeen.`,
    },
    feet: {
      title: 'Kiinnitä jalkapalkit',
      text: (c) =>
        `Käännä pukki jaloilleen. Ruuvaa jalkapalkki kunkin pään jalkaparin sisäkylkeen lattiatasoon: palkki on ${c.mm(c.F)} mm pitkä ja keskitetty jalkaparin kohdalle, jolloin se ulottuu yhtä paljon eteen ja taakse. ` +
        `Kiinnitä jokainen liitos 2 × 5×80 jalan läpi palkkiin. Leveä kanta (${c.mm(c.F)} mm) estää pukkia kaatumasta kyljelleen. Mittaa lävistäjät ja korjaa tarvittaessa, ennen kuin kiristät ruuvit.`,
    },
    braces: {
      title: 'Asenna tukilaudat',
      text: (c) =>
        `Ruuvaa tukilaudat jalkojen ulkokyljille rimmen suuntaisesti noin ${c.mm(c.braceBottom)} mm:n korkeudelle lattiasta (laudan alareuna): jokaiseen jalkaan 2 × 4,5×50 esiporattuna. ` +
        'Laudat sitovat päädyt toisiinsa, joten pukki ei pääse vinoutumaan kuormitettuna. ' +
        (c.count > 1 ? `Tee pari samanlaisia pukkeja. Aseta ne sahatessasi noin ${c.mm(c.F + c.pairGap)} mm:n välein.` : 'Tee tarvittaessa toinen pukki myöhemmin samalla tavalla.'),
    },
    finish: {
      title: 'Viimeistely',
      text: () =>
        'Hio terävät reunat ja rimmen yläpinta (karkeus 80 → 120), ettei pinta naarmuta sahattavaa. ' +
        'Tarkista tasaisella lattialla, ettei pukki keikuta, ja kiilaa tarvittaessa. Rimmen yläpinta kannattaa jättää viimeistelemättä, jos sillä sahataan: se kuluu ja uusitaan helposti.',
    },
  },
};

const en: SawhorseTexts = {
  name: 'Sawhorse',
  description:
    'A sturdy sawhorse of 48×98 timber, single or as a pair. Wide feet on the floor keep it stable and the side braces stop it racking. Good for sawing, painting and as a support for boards.',
  params: {
    height: 'Height',
    width: 'Width',
    count: 'Sawhorses',
    countHelp: 'Number of sawhorses: a pair (2) is the usual choice, since a long board needs two supports.',
  },
  parts: {
    beam: 'Top beam',
    leg: 'Leg',
    foot: 'Foot',
    brace: 'Side brace',
  },
  notes: {
    screw80: (c) => `Legs to the beam and feet to the legs: 2 per joint (${c.footScrews} pcs)`,
    screw50: (c) => `Side braces to the legs: 2 per joint (${c.braceScrews} pcs)`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `From 48×98, cut ${c.count > 1 ? `${c.count} beams` : 'one beam'} at ${c.mm(c.W)} mm, ${4 * c.count} legs at ${c.mm(c.H)} mm and ${2 * c.count} feet at ${c.mm(c.F)} mm. ` +
        `From 22×95, cut ${2 * c.count} side braces at ${c.mm(c.W)} mm. Mark every crosscut with a try square: square ends keep the sawhorse square.`,
    },
    mark: {
      title: 'Mark the leg positions',
      text: (c) =>
        `Mark the leg positions on the front and back faces of the beam: the legs go at the ends of the beam, ${c.mm(c.legInset)} mm wide, with the outer edge flush with the end of the beam and the top flush with the top of the beam. ` +
        'Draw the lines with a try square on both faces so that the front and back legs line up exactly.',
    },
    legs: {
      title: 'Fasten the legs to the beam',
      text: () =>
        `Set the beam on edge and place the legs against its faces on the marks: the top of each leg flush with the top of the beam and the wide face (98 mm) running along the beam. ` +
        `Pre-drill and screw each leg to the beam with 2 × 5×80 (through the leg into the beam). Check with a try square that the legs are square to the beam.`,
    },
    feet: {
      title: 'Fasten the feet',
      text: (c) =>
        `Turn the sawhorse onto its legs. Screw a foot to the inner faces of each leg pair on the floor: the foot is ${c.mm(c.F)} mm long and centred on the leg pair, so it extends equally to the front and back. ` +
        `Fasten each joint with 2 × 5×80 through the leg into the foot. The wide base (${c.mm(c.F)} mm) stops the sawhorse tipping sideways. Measure the diagonals and correct before tightening.`,
    },
    braces: {
      title: 'Fit the side braces',
      text: (c) =>
        `Screw the side braces to the outer faces of the legs, parallel to the beam, with the lower edge about ${c.mm(c.braceBottom)} mm from the floor: 2 × 4.5×50 into each leg, pre-drilled. ` +
        'The braces tie the two ends together, so the sawhorse cannot rack under load. ' +
        (c.count > 1 ? `Build a matching pair. Place them about ${c.mm(c.F + c.pairGap)} mm apart when sawing.` : 'Build a second one later if you need a pair.'),
    },
    finish: {
      title: 'Finishing',
      text: () =>
        'Sand sharp edges and the top of the beam (80 → 120 grit) so it does not scratch the workpiece. ' +
        'Check on a flat floor that the sawhorse does not rock, and shim if needed. Leave the top of the beam untreated if you saw on it: it wears and is easy to replace.',
    },
  },
};

export const SAWHORSE_TEXTS: Record<Lang, SawhorseTexts> = { fi, en };
