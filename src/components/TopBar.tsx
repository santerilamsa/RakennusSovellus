import type { MouseEvent, ReactNode } from 'react';

interface Props {
  catalogHref: string;
  onCatalog: (e: MouseEvent<HTMLAnchorElement>) => void;
  /** Onko katalogi auki (navigaatiolinkin korostus). */
  catalogActive: boolean;
  children?: ReactNode;
}

export function TopBar({ catalogHref, onCatalog, catalogActive, children }: Props) {
  return (
    <header className="topbar">
      <a className="brand" href={catalogHref} onClick={onCatalog}>
        <span className="brand-mark" aria-hidden="true">
          ⊓
        </span>
        <span className="brand-name">RakennusApp</span>
      </a>
      <nav className="topnav" aria-label="Päävalikko">
        <a href={catalogHref} onClick={onCatalog} aria-current={catalogActive ? 'page' : undefined}>
          Kaikki ohjeet
        </a>
      </nav>
      {children}
    </header>
  );
}
