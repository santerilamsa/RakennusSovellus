import { useEffect, useState } from 'react';
import type { BuildResult } from '../core/types';

// Katalogin 3D-pikkukuvat. Kaikki kuvat piirretään YHDELLÄ jaetulla WebGL-rendererillä
// data URL -kuviksi, koska selain sallii vain ~16 samanaikaista WebGL-kontekstia.
// Renderer vapautetaan, kun jono tyhjenee, jotta ohjesivun 3D-näkymä saa kontekstinsa.
// Itse piirto (three.js) on tiedostossa thumbnailRenderer.ts ja ladataan vasta tarvittaessa.

/** Välimuistin koko: vanhimmat käyttämättömät kuvat poistetaan tämän yli. */
export const MAX_CACHED = 120;

const cache = new Map<string, string | null>();
const listeners = new Map<string, Set<() => void>>();
const queue: { key: string; build: () => BuildResult }[] = [];
let scheduled = false;

type Renderer = typeof import('./thumbnailRenderer');
let rendererModule: Promise<Renderer> | null = null;
const loadRenderer = () => (rendererModule ??= import('./thumbnailRenderer'));

/**
 * Pitää välimuistin enintään `max` kuvassa poistamalla vanhimmat kuvat, joita mikään
 * näkymä ei juuri nyt käytä (rakennustila tekee uudet kuvat jokaisella mittamuutoksella).
 */
export function pruneCache(
  entries: Map<string, unknown>,
  inUse: (key: string) => boolean,
  max = MAX_CACHED,
): void {
  for (const key of [...entries.keys()]) {
    if (entries.size <= max) return;
    if (!inUse(key)) entries.delete(key);
  }
}

const inUse = (key: string) => (listeners.get(key)?.size ?? 0) > 0;

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

/** Piirtäjän latauksen uusintaviive: kasvaa jokaisella epäonnistumisella (2 s, 4 s, ... 30 s). */
export function retryDelay(failures: number): number {
  return Math.min(2000 * 2 ** (failures - 1), 30_000);
}

let loadFailures = 0;

async function processQueue() {
  let mod: Renderer;
  try {
    mod = await loadRenderer();
    loadFailures = 0;
  } catch (err) {
    // Paketin lataus epäonnistui (esim. verkko). Työt jäävät jonoon, ja lataus yritetään
    // uudelleen viiveellä. Välimuistiin ei merkitä mitään, jotta kuvat piirtyvät myöhemmin.
    rendererModule = null;
    loadFailures++;
    console.warn('Pikkukuvien piirtäjän lataus epäonnistui', err);
    window.setTimeout(() => {
      scheduled = false;
      if (queue.length > 0) schedule();
    }, retryDelay(loadFailures));
    return;
  }
  scheduled = false;
  const job = queue.shift();
  if (job) {
    let url: string | null = null;
    try {
      url = mod.renderResult(job.build());
    } catch (err) {
      console.warn('Pikkukuvan piirto epäonnistui', err);
    }
    cache.set(job.key, url);
    notify(job.key);
    pruneCache(cache, inUse);
  }
  if (queue.length > 0) schedule();
  else mod.releaseRenderer();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  // Yksi kuva kerrallaan, jotta sivu pysyy responsiivisena.
  window.setTimeout(() => void processQueue(), 0);
}

/**
 * Pikkukuva data URL:na. `undefined` = piirretään, `null` = ei onnistunut (esim. ei WebGL:ää).
 * `key` tunnistaa kuvan välimuistissa (esim. mallin id oletusmitoilla).
 */
export function useThumbnail(key: string, build: () => BuildResult): string | null | undefined {
  const [, force] = useState(0);

  useEffect(() => {
    const fn = () => force((n) => n + 1);
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(fn);
    if (!cache.has(key) && !queue.some((j) => j.key === key)) {
      queue.push({ key, build });
      schedule();
    }
    return () => {
      set.delete(fn);
      if (set.size === 0) listeners.delete(key);
    };
    // build on vakio per key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return cache.get(key);
}
