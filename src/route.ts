import { CATEGORIES, categoryBySlug } from './catalog';
import type { Category, ParamValues, ProjectModel } from './core/types';
import { readUrlState, toQueryString } from './urlState';

// Sovelluksen reitit (polut ovat suhteessa Viten `base`-polkuun, oletus "/"):
//
//   /                              etusivu
//   /ohjeet[?kategoria=<slug>]     ohjekatalogi, valinnainen kategoriasuodatin
//   /ohjeet/<modelId>[?mitat]      mallin ohjesivu, mitat query-parametreina (oletukset pois)
//
// Vanhat jaetut linkit muotoa `/?malli=<id>&mitat` avaavat ohjesivun, ja App vaihtaa
// osoitteen kanoniseen muotoon. Tuntematon polku tai malli ohjautuu katalogiin.

export type Route =
  | { view: 'home' }
  | { view: 'catalog'; category: Category | null }
  | { view: 'plan'; model: ProjectModel; values: ParamValues };

const CATALOG_SEGMENT = 'ohjeet';

/** Polku ilman base-osaa ja ilman alku- ja loppukauttaviivoja, esim. "ohjeet/table". */
function relativePath(pathname: string, base: string): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  const p = pathname.startsWith(b) ? pathname.slice(b.length) : pathname.replace(/^\/+/, '');
  return p.replace(/\/+$/, '');
}

/** Mallin parametrit query-merkkijonosta ilman `malli`-avainta. */
function planRoute(model: ProjectModel, search: string, models: ProjectModel[]): Route {
  const q = new URLSearchParams(search);
  q.set('malli', model.id);
  const { values } = readUrlState(`?${q.toString()}`, models);
  return { view: 'plan', model, values };
}

export function parseRoute(pathname: string, search: string, models: ProjectModel[], base = '/'): Route {
  const segments = relativePath(pathname, base).split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(search);

  if (segments.length === 0) {
    // Vanha jaettu linkki: /?malli=<id>&mitat
    const legacy = models.find((m) => m.id === q.get('malli'));
    return legacy ? planRoute(legacy, search, models) : { view: 'home' };
  }

  if (segments[0] === CATALOG_SEGMENT && segments.length === 2) {
    const model = models.find((m) => m.id === segments[1]);
    if (model) return planRoute(model, search, models);
  }

  return { view: 'catalog', category: categoryBySlug(q.get('kategoria')) };
}

/** Linkin href reitille. `base` on Viten base-polku (import.meta.env.BASE_URL). */
export function routeHref(route: Route, base = '/'): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  if (route.view === 'home') return b;
  if (route.view === 'catalog') {
    const slug = CATEGORIES.find((c) => c.id === route.category)?.slug;
    return `${b}${CATALOG_SEGMENT}${slug ? `?${new URLSearchParams({ kategoria: slug })}` : ''}`;
  }
  const q = new URLSearchParams(toQueryString(route.model, route.values));
  q.delete('malli');
  const qs = q.toString();
  return `${b}${CATALOG_SEGMENT}/${encodeURIComponent(route.model.id)}${qs ? `?${qs}` : ''}`;
}
