import type { ParamDef, ParamValues, ProjectModel } from './core/types';

/** Rajaa arvon parametrin min/max-väliin ja pyöristää askeleeseen. */
export function clampParam(p: ParamDef, value: number): number {
  if (!Number.isFinite(value)) return p.default;
  const stepped = p.step > 0 ? p.min + Math.round((value - p.min) / p.step) * p.step : value;
  const clamped = Math.min(p.max, Math.max(p.min, stepped));
  // Poista liukulukuvirheet (esim. 0.1-askeleet)
  return Number(clamped.toFixed(6));
}

/** Lukee mallin ja parametrit query-merkkijonosta. Tuntemattomat/virheelliset arvot → oletus. */
export function readUrlState(
  search: string,
  models: ProjectModel[],
): { model: ProjectModel; values: ParamValues } {
  const q = new URLSearchParams(search);
  const model = models.find((m) => m.id === q.get('malli')) ?? models[0];
  const values: ParamValues = {};
  for (const p of model.params) {
    const raw = q.get(p.id);
    const n = raw === null || raw.trim() === '' ? NaN : Number(raw.replace(',', '.'));
    values[p.id] = Number.isFinite(n) ? clampParam(p, n) : p.default;
  }
  return { model, values };
}

/** Muodostaa query-merkkijonon (ilman ?-merkkiä). Oletusarvot jätetään pois. */
export function toQueryString(model: ProjectModel, values: ParamValues): string {
  const q = new URLSearchParams();
  q.set('malli', model.id);
  for (const p of model.params) {
    const v = values[p.id];
    if (v !== undefined && v !== p.default) q.set(p.id, String(v));
  }
  return q.toString();
}
