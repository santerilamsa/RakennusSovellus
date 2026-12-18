import { fastenerById, profileById } from './materials';
import type { CutPlan, FastenerUse, ShoppingLine, ShoppingList } from './types';

const roundCents = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

/** 3600 → "3,6 m" */
export function formatMeters(mm: number): string {
  return `${(mm / 1000).toFixed(1).replace('.', ',')} m`;
}

/** Ostoslistan rivien nimet. Oletus suomeksi; käyttöliittymä antaa valitun kielen version. */
export interface ShoppingLabels {
  /** "48×98 × 3,6 m" */
  lumber(profileLabel: string, stockLength: number): string;
  /** Kiinnikkeen nimi (oletus materials.ts:n suomenkielinen nimi). */
  fastenerName(fastenerId: string, fallback: string): string;
  /** "Puuruuvi 5×80 (100 kpl)" */
  pack(name: string, packSize: number): string;
}

export const FI_SHOPPING_LABELS: ShoppingLabels = {
  lumber: (profileLabel, stockLength) => `${profileLabel} × ${formatMeters(stockLength)}`,
  fastenerName: (_id, fallback) => fallback,
  pack: (name, packSize) => `${name} (${packSize} kpl)`,
};

/**
 * Kokoaa ostoslistan: ensin sahatavara (profiili + myyntipituus), sitten kiinnikkeet
 * kokonaisina pakkauksina. Nimet tulevat `labels`-parametrista, luvut eivät riipu kielestä. Rivit ovat siinä järjestyksessä kuin ne esiintyvät syötteessä.
 */
export function buildShoppingList(
  plan: CutPlan,
  fasteners: FastenerUse[],
  labels: ShoppingLabels = FI_SHOPPING_LABELS,
): ShoppingList {
  const lines: ShoppingLine[] = [];

  // Sahatavara
  const lumber = new Map<string, { profileId: string; stockLength: number; count: number }>();
  for (const board of plan.boards) {
    const key = `${board.profileId}@${board.stockLength}`;
    const entry = lumber.get(key);
    if (entry) entry.count++;
    else lumber.set(key, { profileId: board.profileId, stockLength: board.stockLength, count: 1 });
  }
  for (const [key, { profileId, stockLength, count }] of lumber) {
    const profile = profileById(profileId);
    const unitPrice = roundCents(((profile?.pricePerMeter ?? 0) * stockLength) / 1000);
    lines.push({
      kind: 'lumber',
      itemId: key,
      label: labels.lumber(profile?.label ?? profileId, stockLength),
      quantity: count,
      unitPrice,
      total: roundCents(unitPrice * count),
    });
  }

  // Kiinnikkeet: summaa saman kiinnikkeen käytöt, pyöristä ylös pakkauksiin.
  const pieces = new Map<string, number>();
  for (const use of fasteners) {
    if (!(use.quantity > 0)) continue;
    pieces.set(use.fastenerId, (pieces.get(use.fastenerId) ?? 0) + use.quantity);
  }
  for (const [fastenerId, qty] of pieces) {
    const f = fastenerById(fastenerId);
    const packSize = f && f.packSize > 0 ? f.packSize : 1;
    const packs = Math.ceil(qty / packSize);
    const unitPrice = f?.packPrice ?? 0;
    const name = labels.fastenerName(fastenerId, f?.name ?? fastenerId);
    lines.push({
      kind: 'fastener',
      itemId: fastenerId,
      label: packSize > 1 ? labels.pack(name, packSize) : name,
      quantity: packs,
      unitPrice,
      total: roundCents(unitPrice * packs),
    });
  }

  const sumOf = (kind: ShoppingLine['kind']) =>
    roundCents(lines.filter((l) => l.kind === kind).reduce((s, l) => s + l.total, 0));
  const lumberTotal = sumOf('lumber');
  const fastenerTotal = sumOf('fastener');
  const total = roundCents(lumberTotal + fastenerTotal);
  return { lines, total, lumberTotal, fastenerTotal };
}
