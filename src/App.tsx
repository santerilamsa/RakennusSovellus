import { useEffect, useState, type MouseEvent } from 'react';
import { CatalogPage } from './components/CatalogPage';
import { PlanPage } from './components/PlanPage';
import { TopBar } from './components/TopBar';
import type { Category } from './core/types';
import { MODELS } from './models';
import { parseRoute, routeHref, type Route } from './route';

/** Merkitään history.stateen, kun ohjesivu avattiin katalogista → paluu = history.back(). */
interface HistoryState {
  fromCatalog?: boolean;
}

const currentRoute = () => parseRoute(window.location.search, MODELS);

/** Tavallinen vasen klikkaus ilman muokkausnäppäimiä (muuten annetaan selaimen avata uusi välilehti). */
const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

export default function App() {
  // `visit` kasvaa jokaisella navigoinnilla, jotta ohjesivu alustuu URL:n mitoista uudelleen.
  const [{ route, visit }, setNav] = useState(() => ({ route: currentRoute(), visit: 0 }));

  useEffect(() => {
    const onPop = () => setNav((n) => ({ route: currentRoute(), visit: n.visit + 1 }));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title =
      route.view === 'plan' ? `${route.model.name} – RakennusApp` : 'Rakennusohjeet – RakennusApp';
  }, [route]);

  const navigate = (to: Route, e?: MouseEvent<HTMLAnchorElement>) => {
    if (e) {
      if (!isPlainClick(e)) return;
      e.preventDefault();
    }
    const state: HistoryState = { fromCatalog: route.view === 'catalog' };
    window.history.pushState(state, '', routeHref(to, window.location.pathname));
    setNav((n) => ({ route: to, visit: n.visit + 1 }));
    window.scrollTo(0, 0);
  };

  const catalogRoute: Route = { view: 'catalog', category: null };
  const catalogHref = routeHref(catalogRoute, window.location.pathname);

  const goCatalog = (e: MouseEvent<HTMLAnchorElement>) => {
    if (route.view === 'catalog') {
      if (isPlainClick(e)) {
        e.preventDefault();
        setFilter(null);
      }
      return;
    }
    // Katalogista tultaessa palataan historiassa, jolloin suodatin ja vierityskohta säilyvät.
    if (isPlainClick(e) && (window.history.state as HistoryState | null)?.fromCatalog) {
      e.preventDefault();
      window.history.back();
      return;
    }
    navigate(catalogRoute, e);
  };

  const setFilter = (category: Category | null) => {
    const to: Route = { view: 'catalog', category };
    window.history.replaceState(window.history.state, '', routeHref(to, window.location.pathname));
    setNav((n) => ({ ...n, route: to }));
  };

  if (route.view === 'plan') {
    return (
      <PlanPage
        key={visit}
        model={route.model}
        initialValues={route.values}
        catalogHref={catalogHref}
        onCatalog={goCatalog}
      />
    );
  }

  return (
    <div className="app">
      <TopBar catalogHref={catalogHref} onCatalog={goCatalog} catalogActive />
      <CatalogPage category={route.category} onFilter={setFilter} onNavigate={navigate} />
      <footer className="footer">
        Kaikki ohjeet ovat ilmaisia. Mitat millimetreinä — mittaa kahdesti, sahaa kerran.
      </footer>
    </div>
  );
}
