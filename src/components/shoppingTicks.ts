import type { ShoppingLine } from '../core/types';

// Ostoslistan "hankittu"-rastit, erikseen ohjeittain.
// Tallennetaan tuote → rastittu määrä: jos tuote tai määrä muuttuu (mittoja säädettiin),
// rivi näkyy rastittamattomana. Kieli ei vaikuta, koska rivin nimeä ei käytetä tunnisteena.

export type Ticks = Readonly<Record<string, number>>;

const storageKey = (modelId: string) => `rakennusapp.ostokset.${modelId}`;

/** Varasto niille ohjeille, joiden rasteja ei saatu kirjoitettua localStorageen. */
const unsaved = new Map<string, Ticks>();

const lineKey = (line: ShoppingLine) => `${line.kind}:${line.itemId}`;

export const isTicked = (ticks: Ticks, line: ShoppingLine) => ticks[lineKey(line)] === line.quantity;

export function toggleTick(ticks: Ticks, line: ShoppingLine): Ticks {
  const next = { ...ticks };
  if (isTicked(ticks, line)) delete next[lineKey(line)];
  else next[lineKey(line)] = line.quantity;
  return next;
}

export function loadTicks(modelId: string): Ticks {
  const pending = unsaved.get(modelId);
  if (pending) return pending;
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(storageKey(modelId)) ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === 'number')) as Ticks;
  } catch {
    // localStorage estetty tai sisältö rikki: aloitetaan tyhjästä.
    return {};
  }
}

export function saveTicks(modelId: string, ticks: Ticks): void {
  try {
    if (Object.keys(ticks).length === 0) window.localStorage.removeItem(storageKey(modelId));
    else window.localStorage.setItem(storageKey(modelId), JSON.stringify(ticks));
    unsaved.delete(modelId);
  } catch {
    // Tallennus ei onnistu: rastit säilyvät muistissa tämän käynnin ajan.
    unsaved.set(modelId, ticks);
  }
}
