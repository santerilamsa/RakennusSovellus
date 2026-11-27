import { CATEGORIES, categoryBySlug } from './catalog';
import type { Category, ParamValues, ProjectModel } from './core/types';
import { readUrlState, toQueryString } from './urlState';

// Reititys query-parametreilla, jotta vanhat jaetut linkit (?malli=table&length=...) toimivat
// sellaisenaan ja sovellus pyörii missä tahansa staattisessa hostauksessa ilman palvelinreitityksiä.
//   ?malli=<id>[&mitat]  → ohjesivu
//   (tyhjä) / ?kategoria=<slug> → katalogi

export type Route =
  | { view: 'catalog'; category: Category | null }
  | { view: 'plan'; model: ProjectModel; values: ParamValues };

export function parseRoute(search: string, models: ProjectModel[]): Route {
  const q = new URLSearchParams(search);
  const modelId = q.get('malli');
  if (modelId !== null && models.some((m) => m.id === modelId)) {
    const { model, values } = readUrlState(search, models);
    return { view: 'plan', model, values };
  }
  return { view: 'catalog', category: categoryBySlug(q.get('kategoria')) };
}

/** Query-merkkijono (ilman ?-merkkiä) reitille. Katalogi ilman suodatinta = tyhjä. */
export function routeQuery(route: Route): string {
  if (route.view === 'plan') return toQueryString(route.model, route.values);
  if (route.category === null) return '';
  const slug = CATEGORIES.find((c) => c.id === route.category)?.slug;
  return slug ? new URLSearchParams({ kategoria: slug }).toString() : '';
}

/** Linkin href nykyiselle sivupolulle. */
export function routeHref(route: Route, pathname: string): string {
  const qs = routeQuery(route);
  return qs ? `${pathname}?${qs}` : pathname;
}
