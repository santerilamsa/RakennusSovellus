import { SAW_KERF, STOCK_LENGTHS } from './materials';
import type { Cut, CutPlan, Part, StockBoard } from './types';

// Sahausoptimointi.
//
// Kerfimalli: jokainen sahaus vie SAW_KERF mm. Laudasta sahataan kappaleet peräkkäin,
// joten n kappaletta vaatii n sahausta – paitsi jos viimeinen kappale ulottuu tasan
// laudan päähän, jolloin viimeistä sahausta ei tarvita. Siis kappaleet mahtuvat, kun
//   summa(pituudet) + SAW_KERF × (n − 1) ≤ myyntipituus.
// Hukka = myyntipituus − summa(pituudet) (sisältää terän leveydet ja loppupalan).
//
// Algoritmi profiilikohtaisesti: jokaiselle ehdokaskapasiteetille (myyntipituus, johon
// pisin kappale mahtuu) ajetaan First-Fit Decreasing, minkä jälkeen jokainen lauta
// lyhennetään pienimpään riittävään myyntipituuteen. Paras tulos valitaan:
// 1) pienin kokonaismetrimäärä (= kustannus, koska hinta on €/m), 2) vähiten lautoja.

const MAX_STOCK = Math.max(...STOCK_LENGTHS);
const SORTED_STOCK = [...STOCK_LENGTHS].sort((a, b) => a - b);

/** Laudalla tarvittava pituus, kun viimeinen kappale saa päättyä laudan päähän. */
function requiredLength(cuts: Cut[]): number {
  if (cuts.length === 0) return 0;
  const sum = cuts.reduce((s, c) => s + c.length, 0);
  return sum + SAW_KERF * (cuts.length - 1);
}

/** Pienin myyntipituus, johon kappaleet mahtuvat, tai undefined. */
function smallestStockFor(cuts: Cut[]): number | undefined {
  const need = requiredLength(cuts);
  return SORTED_STOCK.find((l) => l >= need);
}

function compareCuts(a: Cut, b: Cut): number {
  return b.length - a.length || a.partId.localeCompare(b.partId) || a.partName.localeCompare(b.partName);
}

/** First-Fit Decreasing yhdellä kapasiteetilla; palauttaa lautojen kappalelistat. */
function firstFitDecreasing(cuts: Cut[], capacity: number): Cut[][] {
  const bins: { cuts: Cut[]; used: number }[] = [];
  for (const cut of cuts) {
    // used = summa + kerf × n (eli seuraava kappale tarvitsee used + pituus ≤ kapasiteetti)
    const bin = bins.find((b) => b.used + cut.length <= capacity);
    if (bin) {
      bin.cuts.push(cut);
      bin.used += cut.length + SAW_KERF;
    } else {
      bins.push({ cuts: [cut], used: cut.length + SAW_KERF });
    }
  }
  return bins.map((b) => b.cuts);
}

function toBoards(profileId: string, bins: Cut[][]): StockBoard[] {
  return bins.map((cuts) => {
    const stockLength = smallestStockFor(cuts);
    if (stockLength === undefined) throw new Error('Sisäinen virhe: lauta ei mahdu myyntipituuteen');
    const sum = cuts.reduce((s, c) => s + c.length, 0);
    return { profileId, stockLength, cuts, waste: stockLength - sum };
  });
}

function totalLength(boards: StockBoard[]): number {
  return boards.reduce((s, b) => s + b.stockLength, 0);
}

function optimizeProfile(profileId: string, cuts: Cut[]): StockBoard[] {
  if (cuts.length === 0) return [];
  const sorted = [...cuts].sort(compareCuts);
  const longest = sorted[0].length;

  let best: StockBoard[] | undefined;
  for (const capacity of SORTED_STOCK) {
    if (capacity < longest) continue;
    const boards = toBoards(profileId, firstFitDecreasing(sorted, capacity));
    if (
      !best ||
      totalLength(boards) < totalLength(best) ||
      (totalLength(boards) === totalLength(best) && boards.length < best.length)
    ) {
      best = boards;
    }
  }
  // Pisimmät laudat ensin, tasatilanteessa alkuperäinen (deterministinen) järjestys.
  return (best ?? []).sort((a, b) => b.stockLength - a.stockLength);
}

/**
 * Jakaa osat myyntipituisiin lautoihin profiileittain.
 * Osat, joiden pituus on 0 tai alle tai joiden määrä on 0, ohitetaan.
 * Osat, jotka ovat pidempiä kuin pisin myyntipituus, päätyvät listaan `unplaceable`.
 */
export function optimizeCuts(parts: Part[]): CutPlan {
  const byProfile = new Map<string, Cut[]>();
  const unplaceable: Cut[] = [];

  for (const part of parts) {
    if (!(part.length > 0) || !(part.quantity > 0)) continue;
    const cut: Cut = { partId: part.id, partName: part.name, length: part.length };
    for (let i = 0; i < part.quantity; i++) {
      if (part.length > MAX_STOCK) {
        unplaceable.push({ ...cut });
        continue;
      }
      const list = byProfile.get(part.profileId) ?? [];
      list.push({ ...cut });
      byProfile.set(part.profileId, list);
    }
  }

  const boards: StockBoard[] = [];
  // Profiilit siinä järjestyksessä kuin ne esiintyvät osaluettelossa.
  for (const [profileId, cuts] of byProfile) {
    boards.push(...optimizeProfile(profileId, cuts));
  }
  return { boards, unplaceable };
}
