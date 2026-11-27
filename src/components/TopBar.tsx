import type { MouseEvent, ReactNode } from 'react';
import { CATEGORIES } from '../catalog';
import { LANGS, useSetLang, useT } from '../i18n';
import { routeHref, type Route } from '../route';
import { HammerIcon } from './HammerIcon';

export type NavigateFn = (to: Route, e?: MouseEvent<HTMLAnchorElement>) => void;

interface Props {
  /** Nykyinen reitti navigaatiolinkkien korostukseen. */
  current: Route;
  onNavigate: NavigateFn;
  base: string;
  /** Lisätoiminnot oikeaan reunaan kielivalitsimen viereen. */
  children?: ReactNode;
}

export function TopBar({ current, onNavigate, base, children }: Props) {
  const { m } = useT();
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
        <a className="brand" aria-label={m.topbar.homeLink} href={routeHref({ view: 'home' }, base)} onClick={(e) => onNavigate({ view: 'home' }, e)}>
          <span className="brand-mark" aria-hidden="true">
            <HammerIcon size={20} />
          </span>
          <span className="brand-name">RakennusApp</span>
        </a>
        <div className="topbar-actions">
          {children}
          <LanguageSwitch />
        </div>
        <nav className="topnav" aria-label={m.topbar.mainNav}>
          {link({ view: 'home' }, m.topbar.home, current.view === 'home')}
          {link({ view: 'catalog', category: null }, m.topbar.allPlans, catalogCategory === null)}
          <span className="topnav-sep" aria-hidden="true" />
          {CATEGORIES.map((c) =>
            link({ view: 'catalog', category: c.id }, m.categories[c.id].label, catalogCategory === c.id, 'topnav-cat'),
          )}
        </nav>
      </div>
    </header>
  );
}

/** FI | EN -valitsin. Vaihto ei muuta reittiä eikä mittoja, vain tekstit. */
function LanguageSwitch() {
  const { lang, m } = useT();
  const setLang = useSetLang();
  return (
    <div className="lang-switch" role="group" aria-label={m.lang.label}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          className="lang-btn"
          aria-pressed={lang === l}
          aria-label={m.lang[l]}
          title={m.lang[l]}
          onClick={() => setLang(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
