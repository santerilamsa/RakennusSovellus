// Lautojen jako: täyttää mitan `span` vierekkäisillä laudoilla, joiden väliin jää pieni tasainen rako.
// Käytetään tasoissa ja taustoissa, joissa lautojen leveys valitaan niin, että rako pysyy pienenä.

export interface BoardLayout {
  /** Valittu laudan leveys. */
  width: number;
  count: number;
  /** Rako lautojen välissä (0 tai suurempi). */
  gap: number;
}

/** 22 mm:n höylälaudat, joista valitaan (22×195 ... 22×70). */
export const BOARD_WIDTHS = [195, 145, 120, 95, 70];

/**
 * Valitsee laudan leveyden ja määrän niin, että laudat mahtuvat mitalle `span`: leveimmän laudan, jolla
 * rako jää enintään `maxGap` mm. Jos mikään ei riitä, pienimmän raon antava. Vähintään kaksi lautaa.
 */
export function boardLayout(span: number, widths: number[] = BOARD_WIDTHS, maxGap = 8): BoardLayout {
  let best: BoardLayout | null = null;
  for (const width of widths) {
    let count = Math.ceil((span + maxGap) / (width + maxGap));
    while (count > 2 && count * width > span) count--;
    if (count < 2 || count * width > span) continue;
    const gap = (span - count * width) / (count - 1);
    if (gap <= maxGap) return { width, count, gap };
    if (!best || gap < best.gap - 1e-9) best = { width, count, gap };
  }
  if (!best) throw new Error(`Lautoja ei voi jakaa mitalle ${span}`);
  return best;
}

/** Lautojen keskipisteet alkaen mitan `span` alkupäästä (0 = ensimmäisen laudan reuna). */
export function boardCenters(layout: BoardLayout): number[] {
  return Array.from({ length: layout.count }, (_, i) => layout.width / 2 + i * (layout.width + layout.gap));
}
