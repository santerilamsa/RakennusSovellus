import type { MouseEvent, ReactNode } from 'react';
import { CATEGORIES } from '../catalog';
import { routeHref, type Route } from '../route';
import { HammerIcon } from './HammerIcon';

export type NavigateFn = (to: Route, e?: MouseEvent<HTMLAnchorElement>) => void;

interface Props {
  /** Nykyinen reitti navigaatiolinkkien korostukseen. */
  current: Route;
  onNavigate: NavigateFn;
  base: string;
  /** Oikean reunan toiminnot (esim. linkin kopiointi ohjesivulla). */
  children?: ReactNode;
}

export function TopBar({ current, onNavigate, base, children }: Props) {
  const link = (to: Route, label: string, active: boolean, className?: string) => (
    <a
      key={label}
      className={className}
      href={routeHref(to, base)}
      onClick={(e) => onNavigate(to, e)}
      aria-current={active ? 'page' : undefined}
    >
      {label}
    </a>
  );
  const catalogCategory = current.view === 'catalog' ? current.category : undefined;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href={routeHref({ view: 'home' }, base)} onClick={(e) => onNavigate({ view: 'home' }, e)}>
          <span className="brand-mark" aria-hidden="true">
            <HammerIcon size={20} />
          </span>
          <span className="brand-name">RakennusApp</span>
        </a>
        {children && <div className="topbar-actions">{children}</div>}
        <nav className="topnav" aria-label="Päävalikko">
          {link({ view: 'home' }, 'Etusivu', current.view === 'home')}
          {link({ view: 'catalog', category: null }, 'Kaikki ohjeet', catalogCategory === null)}
          <span className="topnav-sep" aria-hidden="true" />
          {CATEGORIES.map((c) =>
            link({ view: 'catalog', category: c.id }, c.label, catalogCategory === c.id, 'topnav-cat'),
          )}
        </nav>
      </div>
    </header>
  );
}
