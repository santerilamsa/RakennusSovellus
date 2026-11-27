import { useMemo, type CSSProperties } from 'react';
import {
  CATEGORIES,
  categoryCounts,
  categoryInfo,
  catalogEntries,
  filterEntries,
  type CatalogEntry,
} from '../catalog';
import type { Category } from '../core/types';
import { defaultValues, MODELS } from '../models';
import { routeHref, type Route } from '../route';
import type { NavigateFn } from './TopBar';
import { ModelThumbnail, PlanIcon } from './ModelThumbnail';
import './CatalogPage.css';

interface Props {
  category: Category | null;
  onFilter: (category: Category | null) => void;
  onNavigate: NavigateFn;
  base: string;
}

export function CatalogPage({ category, onFilter, onNavigate, base }: Props) {
  const entries = useMemo(() => catalogEntries(MODELS), []);
  const counts = useMemo(() => categoryCounts(entries), [entries]);
  const visible = filterEntries(entries, category);

  const pills: { id: Category | null; label: string; color: string; count: number }[] = [
    { id: null, label: 'Kaikki', color: 'var(--steel-800)', count: counts.all },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.label, color: c.color, count: counts[c.id] })),
  ];

  return (
    <main className="catalog">
      <header className="catalog-hero">
        <h1>Kaikki rakennusohjeet.</h1>
        <p className="lead">
          Valitse mitat, ja jokainen ohje laskee sahaus- ja ostoslistan juuri niiden mukaan.
        </p>
      </header>

      <div className="cat-filter" role="group" aria-label="Suodata kategorian mukaan">
        {pills.map((p) => (
          <button
            key={p.id ?? 'all'}
            type="button"
            className="cat-pill"
            style={{ '--cat': p.color } as CSSProperties}
            aria-pressed={category === p.id}
            onClick={() => onFilter(p.id)}
          >
            {p.label}
            <span className="cat-pill-count">{p.count}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="empty">Tässä kategoriassa ei ole vielä ohjeita.</p>
      ) : (
        <ul className="plan-grid">
          {visible.map((e) => (
            <li key={e.id}>
              <PlanCard entry={e} onNavigate={onNavigate} base={base} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function PlanCard({
  entry,
  onNavigate,
  base,
}: {
  entry: CatalogEntry;
  onNavigate: NavigateFn;
  base: string;
}) {
  const cat = categoryInfo(entry.category);
  const style = { '--cat': cat.color } as CSSProperties;

  const body = (
    <>
      <div className="plan-thumb">
        {entry.kind === 'model' ? <ModelThumbnail model={entry.model} /> : <PlanIcon />}
      </div>
      <div className="plan-info">
        <h2 className="plan-name">{entry.name}</h2>
        <div className="plan-tags">
          <span className="cat-tag">{cat.label}</span>
          <span className="plan-tag">{entry.kind === 'model' ? 'Omat mitat' : 'Tulossa'}</span>
        </div>
        <p className="plan-adjusts">
          <span className="plan-adjusts-label">Säädät</span> {entry.adjusts.join(' · ')}
        </p>
      </div>
    </>
  );

  if (entry.kind === 'upcoming') {
    return (
      <div className="plan-card upcoming" style={style} aria-disabled="true">
        {body}
      </div>
    );
  }

  const route: Route = { view: 'plan', model: entry.model, values: defaultValues(entry.model) };
  return (
    <a
      className="plan-card"
      style={style}
      href={routeHref(route, base)}
      onClick={(e) => onNavigate(route, e)}
    >
      {body}
    </a>
  );
}
