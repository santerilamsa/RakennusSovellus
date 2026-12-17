import type { Lang } from '../i18n/lang';

// Halkotelineen tekstit kielittäin. Laskenta on firewoodRack.ts:ssä.

export interface FirewoodRackTextCtx {
  mm: (v: number) => string;
  L: number;
  H: number;
  D: number;
  roof: boolean;
  railLen: number;
  endLen: number;
  endCount: number;
  floorBoards: number;
  floorGap: number;
  roofBoards: number;
  perSide: number;
  roofLen: number;
  roofDepth: number;
  height: number;
  baseY: number;
  roofHeight: number;
  screws80: number;
  screws120: number;
  screws50: number;
}

type Text = (c: FirewoodRackTextCtx) => string;

export interface FirewoodRackTexts {
  name: string;
  description: string;
  params: { length: string; height: string; heightHelp: string; depth: string; depthHelp: string; roof: string; roofHelp: string };
  parts: {
    post: string; baseRail: string; floorBoard: string; endBoard: string; roofBeam: string;
    roofRailLow: string; roofRailHigh: string; roofBoardFront: string; roofBoardBack: string;
  };
  notes: { screw80: Text; screw50: Text; screw120: Text };
  steps: Record<'cut' | 'frame' | 'floor' | 'ends' | 'roof' | 'finish', { title: string; text: Text }>;
}

const fi: FirewoodRackTexts = {
  name: 'Halkoteline',
  description:
    'Halkoteline, jonka pohja on irti maasta: pystyt, pohjakiskot ja raolliset pohjalaudat sekä valinnainen porrastettu katos. Pituus, korkeus ja syvyys säädettävissä.',
  params: {
    length: 'Pituus',
    height: 'Korkeus',
    heightHelp: 'Pystyjen korkeus. Katoksen kanssa kokonaiskorkeus on noin 170 mm suurempi.',
    depth: 'Syvyys',
    depthHelp: 'Sovita halkojen pituuteen: 330 mm:n halot mahtuvat 350–400 mm:n syvyyteen, kaksi riviä 600 mm:n syvyyteen.',
    roof: 'Katos (0 = ei, 1 = on)',
    roofHelp: 'Katos pitää halot kuivina. 3D-kuvassa kallistus on porrastettu kahdella laudoitustasolla.',
  },
  parts: {
    post: 'Pysty',
    baseRail: 'Pohjakisko',
    floorBoard: 'Pohjalauta',
    endBoard: 'Päätylauta',
    roofBeam: 'Katon päätypalkki',
    roofRailLow: 'Katon matala kisko',
    roofRailHigh: 'Katon korkea kisko',
    roofBoardFront: 'Kattolauta (etu)',
    roofBoardBack: 'Kattolauta (taka)',
  },
  notes: {
    screw80: (c) => `Pohjakiskot pystyihin ja katon kiskot päätypalkkeihin: ${c.screws80} kpl, ruostumaton tai kuumasinkitty`,
    screw50: (c) => `Pohja-, pääty- ja kattolaudat: ${c.screws50} kpl, ruostumaton tai kuumasinkitty`,
    screw120: (c) => `Päätypalkit pystyjen päihin: ${c.screws120} kpl, ruostumaton tai kuumasinkitty`,
  },
  steps: {
    cut: {
      title: 'Sahaa osat',
      text: (c) =>
        `Sahaa 48×48-puusta 4 pystyä ${c.mm(c.H)} mm. Sahaa 48×98-puusta 2 pohjakiskoa ${c.mm(c.railLen)} mm. Sahaa 22×95-laudasta ${c.floorBoards} pohjalautaa ${c.mm(c.D)} mm ja ${c.endCount * 2} päätylautaa ${c.mm(c.endLen)} mm. ` +
        (c.roof
          ? `Katokseen: 2 päätypalkkia ${c.mm(c.roofDepth)} mm, ${c.perSide} matalaa kiskoa ja ${c.perSide} korkeaa kiskoa ${c.mm(c.L)} mm sekä ${c.roofBoards} kattolautaa ${c.mm(c.roofLen)} mm (22×145). `
          : '') +
        'Käytä painekyllästettyä puuta ja sivele sahatut päät kyllästysaineella.',
    },
    frame: {
      title: 'Kokoa runko',
      text: (c) =>
        `Ruuvaa pohjakiskot pystyjen väliin pitkille sivuille niin, että kiskojen alapinta on ${c.mm(c.baseY)} mm lattiasta ja päät ovat pystyjen sisäpintoja vasten. Käytä 2 × 5×80 jokaiseen päähän pystyn läpi ja tarkista kulmat kulmaviivaimella. ` +
        'Käytä ruostumattomia tai kuumasinkittyjä ruuveja. Pohja pysyy irti maasta, joten halot kuivuvat alhaaltakin.',
    },
    floor: {
      title: 'Asenna pohjalaudat',
      text: (c) =>
        `Ruuvaa ${c.floorBoards} pohjalautaa poikittain pohjakiskojen päälle ja jätä väliin noin ${c.mm(Math.round(c.floorGap))} mm rako, jotta vesi valuu pois ja ilma kiertää. ` +
        'Käytä 2 × 4,5×50 jokaiseen kiskoon.',
    },
    ends: {
      title: 'Asenna päätylaudat',
      text: (c) =>
        `Ruuvaa päätylaudat (${c.mm(c.endLen)} mm) vaakasuoraan pystyjen väliin pitkien sivujen päihin, ${c.endCount} lautaa per pääty, noin 200 mm:n välein. ` +
        'Ne pitävät pinon päistä paikallaan. Jätä pitkät sivut avoimiksi ilmankiertoa varten.',
    },
    roof: {
      title: 'Asenna katos',
      text: (c) =>
        `Ruuvaa päätypalkit pystyjen päälle syvyyssuuntaan (6×120 kunkin pystyn yläpäähän). Aseta ${c.perSide} matalaa 48×48-kiskoa etupuolelle ja ${c.perSide} korkeaa 48×98-kiskoa (pystyssä) takapuolelle palkkien päälle ja ruuvaa ne 5×80:lla. ` +
        `Ruuvaa kattolaudat kiskojen päälle: etupuolen laudat matalille ja takapuolen korkeille kiskoille, jolloin katto on porrastettu ja vesi valuu eteen. 3D-kuva approksimoi kaltevan katon kahdella tasolla, koska osat ovat vain suorakulmaisia. ` +
        `Katon ulkonema on noin 60 mm pituussuunnassa ja sivuilla.`,
    },
    finish: {
      title: 'Viimeistele ja aseta paikalleen',
      text: () =>
        'Hio terävät reunat ja käsittele kaikki pinnat ulkokäyttöön tarkoitetulla puunsuoja-aineella tai öljyllä; käsittele päätypinnat huolella. ' +
        'Aseta teline tasaiselle laatta- tai sorapohjalle vesivaakaa apuna käyttäen ja kallista tarvittaessa hieman eteenpäin vedenpoiston takia. Pidä teline etäällä talon seinästä, jotta ilma kiertää.',
    },
  },
};

const en: FirewoodRackTexts = {
  name: 'Firewood rack',
  description:
    'Firewood rack with the floor raised off the ground: posts, base rails and a slatted floor, plus an optional stepped roof. Length, height and depth are adjustable.',
  params: {
    length: 'Length',
    height: 'Height',
    heightHelp: 'Post height. With the roof the overall height is about 170 mm more.',
    depth: 'Depth',
    depthHelp: 'Match it to your log length: 330 mm logs fit a depth of 350–400 mm, two rows need 600 mm.',
    roof: 'Roof (0 = no, 1 = yes)',
    roofHelp: 'The roof keeps the logs dry. In the 3D view the slope is approximated with two board levels.',
  },
  parts: {
    post: 'Post',
    baseRail: 'Base rail',
    floorBoard: 'Floor board',
    endBoard: 'End board',
    roofBeam: 'Roof end beam',
    roofRailLow: 'Roof rail (low)',
    roofRailHigh: 'Roof rail (high)',
    roofBoardFront: 'Roof board (front)',
    roofBoardBack: 'Roof board (back)',
  },
  notes: {
    screw80: (c) => `Base rails to posts and roof rails to end beams: ${c.screws80} pcs, stainless or hot-dip galvanized`,
    screw50: (c) => `Floor, end and roof boards: ${c.screws50} pcs, stainless or hot-dip galvanized`,
    screw120: (c) => `End beams to the tops of the posts: ${c.screws120} pcs, stainless or hot-dip galvanized`,
  },
  steps: {
    cut: {
      title: 'Cut the parts',
      text: (c) =>
        `Cut 4 posts ${c.mm(c.H)} mm from 48×48. Cut 2 base rails ${c.mm(c.railLen)} mm from 48×98. Cut ${c.floorBoards} floor boards ${c.mm(c.D)} mm and ${c.endCount * 2} end boards ${c.mm(c.endLen)} mm from 22×95. ` +
        (c.roof
          ? `For the roof: 2 end beams ${c.mm(c.roofDepth)} mm, ${c.perSide} low rails and ${c.perSide} high rails ${c.mm(c.L)} mm, and ${c.roofBoards} roof boards ${c.mm(c.roofLen)} mm (22×145). `
          : '') +
        'Use pressure-treated wood and brush preservative on the cut ends.',
    },
    frame: {
      title: 'Build the frame',
      text: (c) =>
        `Screw the base rails between the posts on the long sides so that the underside of the rails is ${c.mm(c.baseY)} mm above the floor and the ends sit against the inner faces of the posts. Use 2 × 5×80 at each end through the post and check the corners with a square. ` +
        'Use stainless or hot-dip galvanized screws. The floor stays off the ground, so the logs also dry from below.',
    },
    floor: {
      title: 'Fit the floor boards',
      text: (c) =>
        `Screw ${c.floorBoards} floor boards across the base rails with a gap of about ${c.mm(Math.round(c.floorGap))} mm so that water drains away and air circulates. ` +
        'Use 2 × 4.5×50 per rail.',
    },
    ends: {
      title: 'Fit the end boards',
      text: (c) =>
        `Screw the end boards (${c.mm(c.endLen)} mm) horizontally between the posts at both ends, ${c.endCount} boards per end at about 200 mm intervals. ` +
        'They keep the stack from sliding out of the ends. Leave the long sides open for ventilation.',
    },
    roof: {
      title: 'Fit the roof',
      text: (c) =>
        `Screw the end beams on top of the posts, running front to back (6×120 into the top of each post). Lay ${c.perSide} low 48×48 rails at the front and ${c.perSide} high 48×98 rails (on edge) at the back across the beams and screw them down with 5×80. ` +
        'Screw the roof boards on the rails: front boards on the low rails and back boards on the high rails, so the roof is stepped and water runs to the front. The 3D view approximates a sloped roof with two levels because parts are only rectangular boxes. ' +
        'The roof overhangs about 60 mm at the ends and sides.',
    },
    finish: {
      title: 'Finish and put in place',
      text: () =>
        'Sand sharp edges and treat all surfaces with an exterior wood preservative or oil; treat the end grain carefully. ' +
        'Stand the rack on a level bed of paving slabs or gravel using a level, and tilt it slightly forward if needed for drainage. Keep it away from the house wall so air can circulate.',
    },
  },
};

export const FIREWOOD_RACK_TEXTS: Record<Lang, FirewoodRackTexts> = { fi, en };
