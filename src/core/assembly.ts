// Kokoamisanimaation aikataulu: missä järjestyksessä ja milloin kukin kappale
// lasketaan paikalleen. Johdetaan rakennusohjeen vaiheista (highlightPartIds),
// joten jokainen malli saa animaation ilman omaa koodia.
// Ajat sekunteina.

import type { Box, BuildResult, Part } from './types';

/** Yhden kappaleen lento paikalleen. */
export interface AssemblyPiece {
  partId: string;
  /** Indeksi osan placements-listassa. */
  index: number;
  box: Box;
  /** Vaihe, jossa kappale kootaan. */
  stepIndex: number;
  start: number;
  end: number;
}

/** Yhden ohjevaiheen aikaikkuna animaatiossa. */
export interface AssemblyStage {
  stepIndex: number;
  start: number;
  end: number;
  /** Korostettavat osat tämän vaiheen aikana (tyhjä, jos vaihe koskee kaikkia osia). */
  highlightPartIds: string[];
}

export interface AssemblyPlan {
  pieces: AssemblyPiece[];
  stages: AssemblyStage[];
  duration: number;
}

/** Yhden kappaleen lennon kesto. */
export const PIECE_FLIGHT = 0.7;
/** Viive peräkkäisten kappaleiden välillä samassa vaiheessa. */
const STAGGER = 0.16;
/** Vaiheen kappaleiden porrastuksen enimmäiskesto (paljon rimoja → tiheämpi tahti). */
const MAX_STAGGER_SPAN = 2.4;
/** Tauko vaiheen lopussa, jotta valmiin vaiheen ehtii nähdä. */
const STAGE_HOLD = 0.6;
/** Vaihe ilman uusia kappaleita (sahaus, viimeistely) näytetään näin kauan. */
const EMPTY_STAGE = 1.2;

/**
 * Laskee kokoamisjärjestyksen. Kappale kootaan ensimmäisessä vaiheessa, jonka
 * `assemblesPartIds` sisältää sen osan. Jos kenttää ei ole, käytetään korostettuja osia,
 * pois lukien vaiheet jotka korostavat kaikkia osia (esim. sahaus, hionta).
 * Kappaleet, joita mikään vaihe ei mainitse, kootaan viimeisessä vaiheessa.
 * Vaiheen sisällä kappaleet tulevat alhaalta ylöspäin.
 */
export function buildAssemblyPlan(result: BuildResult): AssemblyPlan {
  const partIds = result.parts.filter((p) => p.placements.length > 0).map((p) => p.id);
  const steps = result.steps;
  const coversAll = (ids: string[]) => {
    const set = new Set(ids);
    return partIds.length > 0 && partIds.every((id) => set.has(id));
  };

  // Osa → vaihe, jossa se kootaan.
  const lastStep = Math.max(0, steps.length - 1);
  const stepOf = new Map<string, number>();
  steps.forEach((s, i) => {
    // Erikseen annettu kokoamislista ohittaa päättelyn (merkintävaiheet antavat tyhjän listan).
    const ids = s.assemblesPartIds ?? (coversAll(s.highlightPartIds) ? [] : s.highlightPartIds);
    for (const id of ids) if (!stepOf.has(id)) stepOf.set(id, i);
  });

  const stageCount = Math.max(1, steps.length);
  const byStage: Omit<AssemblyPiece, 'start' | 'end'>[][] = Array.from({ length: stageCount }, () => []);
  result.parts.forEach((part) => {
    const stepIndex = stepOf.get(part.id) ?? lastStep;
    part.placements.forEach((box, index) => byStage[stepIndex].push({ partId: part.id, index, box, stepIndex }));
  });

  const pieces: AssemblyPiece[] = [];
  const stages: AssemblyStage[] = [];
  let t = 0;
  for (let s = 0; s < stageCount; s++) {
    // Saman osan kappaleet peräkkäin (yksi kuva per osa), osat alimmasta kappaleesta
    // alkaen ja osan sisällä alhaalta ylös. Lajittelu on vakaa.
    // Tasatilanteessa osat osaluettelon järjestyksessä: vertailu on johdonmukainen, joten
    // saman osan kappaleet eivät sekoitu toisen osan kappaleiden väliin.
    const lowest = new Map<string, number>();
    const order = new Map<string, number>();
    for (const p of byStage[s]) {
      lowest.set(p.partId, Math.min(lowest.get(p.partId) ?? Infinity, bottom(p.box)));
      if (!order.has(p.partId)) order.set(p.partId, order.size);
    }
    const list = byStage[s]
      .slice()
      .sort(
        (a, b) =>
          lowest.get(a.partId)! - lowest.get(b.partId)! ||
          order.get(a.partId)! - order.get(b.partId)! ||
          bottom(a.box) - bottom(b.box),
      );
    const stagger = list.length > 1 ? Math.min(STAGGER, MAX_STAGGER_SPAN / (list.length - 1)) : 0;
    const start = t;
    list.forEach((p, i) => {
      const ps = start + i * stagger;
      pieces.push({ ...p, start: ps, end: ps + PIECE_FLIGHT });
    });
    const end =
      list.length > 0 ? start + (list.length - 1) * stagger + PIECE_FLIGHT + STAGE_HOLD : start + EMPTY_STAGE;
    const ids = steps[s]?.highlightPartIds ?? [];
    stages.push({ stepIndex: s, start, end, highlightPartIds: coversAll(ids) ? [] : ids });
    t = end;
  }

  return { pieces, stages, duration: t };
}

const bottom = (b: Box) => Math.round(b.y - b.sy / 2);

/** Vaihe, joka on käynnissä hetkellä t (lopussa viimeinen vaihe). */
export function stageAt(plan: AssemblyPlan, t: number): number {
  for (let i = 0; i < plan.stages.length; i++) {
    if (t < plan.stages[i].end) return i;
  }
  return plan.stages.length - 1;
}

/** Kappaleen eteneminen 0 (ei vielä näkyvissä) … 1 (paikallaan), pehmennettynä. */
export function pieceProgress(piece: AssemblyPiece, t: number): number {
  if (t <= piece.start) return 0;
  if (t >= piece.end) return 1;
  const x = (t - piece.start) / (piece.end - piece.start);
  // Hidastuu loppua kohti, kuin kappale laskettaisiin paikalleen. Ei ylitystä,
  // jottei kappale käy lattian tai toisen osan sisällä.
  return 1 - Math.pow(1 - x, 3);
}

/** Yksi kuva vaiheen sisällä: saman osan kappaleet paikalleen. */
export interface AssemblyFrame {
  stepIndex: number;
  partId: string;
  count: number;
  start: number;
  /** Kuvan loppu: tähän mennessä kaikki kuvan kappaleet ovat paikallaan. */
  end: number;
}

/** Vaiheen kuvat (kuva kuvalta -ohje). Vaiheella ilman uusia kappaleita ei ole kuvia. */
export function stageFrames(plan: AssemblyPlan, stepIndex: number): AssemblyFrame[] {
  const frames: AssemblyFrame[] = [];
  for (const p of plan.pieces) {
    if (p.stepIndex !== stepIndex) continue;
    const last = frames[frames.length - 1];
    if (last && last.partId === p.partId) {
      last.count++;
      last.end = Math.max(last.end, p.end);
    } else {
      frames.push({ stepIndex, partId: p.partId, count: 1, start: p.start, end: p.end });
    }
  }
  return frames;
}

/** Vaiheessa tarvittavat osat: uudet kappaleet, tai jos niitä ei ole, vaiheen korostamat osat kokonaan. */
export function stageGather(plan: AssemblyPlan, result: BuildResult, stepIndex: number): { part: Part; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of plan.pieces) if (p.stepIndex === stepIndex) counts.set(p.partId, (counts.get(p.partId) ?? 0) + 1);
  if (counts.size === 0) {
    const ids = new Set(result.steps[stepIndex]?.highlightPartIds ?? []);
    return result.parts.filter((p) => ids.has(p.id) && p.quantity > 0).map((part) => ({ part, count: part.quantity }));
  }
  return result.parts.filter((p) => counts.has(p.id)).map((part) => ({ part, count: counts.get(part.id)! }));
}

/** Rakennelma sellaisena kuin se on hetkellä t: vain paikalleen ehtineet kappaleet. */
export function resultAt(plan: AssemblyPlan, result: BuildResult, t: number): BuildResult {
  const placed = new Map<string, Set<number>>();
  for (const p of plan.pieces) {
    if (p.end > t + 1e-6) continue;
    let set = placed.get(p.partId);
    if (!set) placed.set(p.partId, (set = new Set()));
    set.add(p.index);
  }
  const parts = result.parts
    .map((part) => {
      const set = placed.get(part.id);
      const placements = part.placements.filter((_, i) => set?.has(i));
      return { ...part, quantity: placements.length, placements };
    })
    .filter((part) => part.placements.length > 0);
  return { ...result, parts };
}
