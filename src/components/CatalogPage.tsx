import { useMemo, type CSSProperties } from 'react';
import {
  CATEGORIES,
  categoryCounts,
  categoryInfo,
  catalogEntries,
  filterEntries,
  UPCOMING_PLANS,
  type CatalogEntry,
} from '../catalog';
import type { Category } from '../core/types';
import { LOCALES } from '../i18n/lang';
import { useT, type Messages } from '../i18n';
import { defaultValues, modelsFor } from '../models';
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
  const { lang, m } = useT();
  const entries = useMemo(() => {
    const upcoming = UPCOMING_PLANS.map((u) => ({ ...u, ...upcomingText(m, u.id) }));
    return catalogEntries(modelsFor(lang), upcoming, LOCALES[lang]);
  }, [lang, m]);
  const counts = useMemo(() => categoryCounts(entries), [entries]);
  const visible = filterEntries(entries, category);

  const pills: { id: Category | null; label: string; color: string; count: number }[] = [
    { id: null, label: m.catalog.all, color: 'var(--steel-800)', count: counts.all },
    ...CATEGORIES.map((c) => ({ id: c.id, label: m.categories[c.id].label, color: c.color, count: counts[c.id] })),
  ];

  return (
    <main className="catalog">
      <header className="catalog-hero">
        <h1>{m.catalog.title}</h1>
        <p className="lead">{m.catalog.lead}</p>
      </header>

      <div className="cat-filter" role="group" aria-label={m.catalog.filterLabel}>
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
        <p className="empty">{m.catalog.empty}</p>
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
  const { m } = useT();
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
          <span className="cat-tag">{m.categories[cat.id].label}</span>
          <span className="plan-tag">{entry.kind === 'model' ? m.catalog.customSize : m.catalog.upcoming}</span>
        </div>
        <p className="plan-adjusts">
          <span className="plan-adjusts-label">{m.catalog.adjusts}</span> {entry.adjusts.join(' · ')}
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

/** Tulossa-kortin nimi ja säädöt valitulla kielellä (tuntematon id: catalog.ts:n suomenkieliset). */
function upcomingText(m: Messages, id: string): { name: string; adjusts: string[] } | undefined {
  return (m.upcoming as Record<string, { name: string; adjusts: string[] }>)[id];
}
