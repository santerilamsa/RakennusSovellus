import { useMemo, type CSSProperties, type MouseEvent } from 'react';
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
import { useThumbnail } from './thumbnails';
import './CatalogPage.css';

interface Props {
  category: Category | null;
  onFilter: (category: Category | null) => void;
  onNavigate: (route: Route, e: MouseEvent<HTMLAnchorElement>) => void;
}

export function CatalogPage({ category, onFilter, onNavigate }: Props) {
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
              <PlanCard entry={e} onNavigate={onNavigate} />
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
}: {
  entry: CatalogEntry;
  onNavigate: Props['onNavigate'];
}) {
  const cat = categoryInfo(entry.category);
  const style = { '--cat': cat.color } as CSSProperties;

  const body = (
    <>
      <div className="plan-thumb">
        {entry.kind === 'model' ? <ModelThumb entry={entry} /> : <UpcomingIcon />}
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
      href={routeHref(route, window.location.pathname)}
      onClick={(e) => onNavigate(route, e)}
    >
      {body}
    </a>
  );
}

function ModelThumb({ entry }: { entry: Extract<CatalogEntry, { kind: 'model' }> }) {
  const { model } = entry;
  const url = useThumbnail(`${model.id}:default`, () => model.build(defaultValues(model)));
  if (url) return <img src={url} alt={`${entry.name} oletusmitoilla`} loading="lazy" />;
  if (url === null) return <UpcomingIcon />;
  return <span className="plan-thumb-loading" aria-label="Ladataan esikatselua" />;
}

/** Yleinen lautakuvake tulossa-korteille ja varakuvaksi. */
function UpcomingIcon() {
  return (
    <svg className="plan-thumb-icon" viewBox="0 0 64 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M8 18 32 8l24 10-24 10L8 18Z" />
        <path d="M8 18v6l24 10 24-10v-6" />
        <path d="M14 26v14m36-14v14M24 34v10m16-10v10" strokeLinecap="round" />
      </g>
    </svg>
  );
}
