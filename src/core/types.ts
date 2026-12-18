// Yhteiset tyypit. Kaikki mitat millimetreinä, hinnat euroina.
// 3D-koordinaatisto: X = leveys (oikealle), Y = korkeus (ylös), Z = syvyys (katsojaa kohti).
// Origo on lattiatasossa rakennelman keskellä.

/** Käyttäjän säädettävä mitta tai valinta. */
export interface ParamDef {
  id: string;
  label: string;
  unit: 'mm' | 'kpl';
  min: number;
  max: number;
  step: number;
  default: number;
  help?: string;
}

export type ParamValues = Record<string, number>;

/** Suorakulmainen kappale 3D:ssä: keskipiste ja koko akseleittain. */
export interface Box {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

/** Yksi sahattava osa (voi olla useita samanlaisia kappaleita). */
export interface Part {
  id: string; // esim. "leg"
  name: string; // esim. "Jalka"
  profileId: string; // viittaus materials.ts PROFILES-listaan
  length: number; // sahauspituus
  quantity: number;
  /** Yksi Box jokaista kappaletta kohden (placements.length === quantity). */
  placements: Box[];
}

export interface FastenerUse {
  fastenerId: string; // viittaus materials.ts FASTENERS-listaan
  quantity: number;
  note?: string; // esim. "jalat runkoon"
}

export interface BuildStep {
  id: string;
  title: string;
  /** Valmis teksti, johon mitat on jo sijoitettu. */
  text: string;
  /** Osat, jotka korostetaan 3D-näkymässä tämän vaiheen aikana. */
  highlightPartIds: string[];
  /**
   * Osat, jotka kokoamisanimaatio kokoaa tässä vaiheessa. Puuttuessa päätellään
   * highlightPartIds-kentästä. Tyhjä lista = vaihe ei kokoa mitään (esim. merkintä).
   */
  assemblesPartIds?: string[];
  toolIds: string[];
}

export interface BuildResult {
  parts: Part[];
  fasteners: FastenerUse[];
  toolIds: string[];
  steps: BuildStep[];
  /** Ulkomitat esikatselua varten. */
  overall: { width: number; height: number; depth: number };
}

export type Difficulty = 1 | 2 | 3;

/** Ohjekatalogin kategoria. Nimet ja värit: `src/catalog.ts`. */
export type Category = 'furniture' | 'workshop' | 'storage' | 'outdoor' | 'garden' | 'kids';

/** Rakennusohje = parametrit + funktio joka laskee kaiken muun. */
export interface ProjectModel {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  category: Category;
  params: ParamDef[];
  build(values: ParamValues): BuildResult;
}

// ---- Sahausoptimoinnin tulokset ----

export interface Cut {
  partId: string;
  partName: string;
  length: number;
}

export interface StockBoard {
  profileId: string;
  stockLength: number; // myyntipituus
  cuts: Cut[];
  waste: number; // hukka mm (sis. terän leveydet)
}

export interface CutPlan {
  boards: StockBoard[];
  /** Osat joita ei voi sahata mistään myyntipituudesta (liian pitkiä). */
  unplaceable: Cut[];
}

export interface ShoppingLine {
  kind: 'lumber' | 'fastener';
  itemId: string;
  label: string; // esim. "48×98 × 3,6 m" tai "Puuruuvi 5×80 (200 kpl)"
  quantity: number; // ostettavat kappaleet / pakkaukset
  unitPrice: number;
  total: number;
}

export interface ShoppingList {
  lines: ShoppingLine[];
  total: number;
  /** Puutavarariviien summa (total = lumberTotal + fastenerTotal). */
  lumberTotal: number;
  /** Kiinnikerivien summa kokonaisina pakkauksina. */
  fastenerTotal: number;
}
