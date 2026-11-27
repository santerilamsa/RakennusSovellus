import { useEffect, useState, type MouseEvent } from 'react';
import { categoryBySlug, CATEGORIES } from './catalog';
import { CatalogPage } from './components/CatalogPage';
import { PlanPage } from './components/PlanPage';
import { TopBar } from './components/TopBar';
import type { Category } from './core/types';
import { defaultValues, MODELS } from './models';
import { parseRoute, routeHref, type Route } from './route';

// Reititin. Reitit ja URL-muodot on kuvattu tiedostossa src/route.ts.

const BASE = import.meta.env.BASE_URL;

/** Tallennetaan history.stateen: mistä näkymästä tähän tultiin (paluulinkki käyttää history.back()). */
interface HistoryState {
  from?: Route['view'];
}

const currentRoute = () => parseRoute(window.location.pathname, window.location.search, MODELS, BASE);

/** Tavallinen vasen klikkaus ilman muokkausnäppäimiä (muuten selain saa avata uuden välilehden). */
const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

const sameUrl = (href: string) => href === window.location.pathname + window.location.search;

export default function App() {
  // `visit` kasvaa jokaisella navigoinnilla, jotta ohjesivu alustuu URL:n mitoista uudelleen.
  const [{ route, visit }, setNav] = useState(() => ({ route: currentRoute(), visit: 0 }));

  // Vanhat linkit (/?malli=...) ja muut ei-kanoniset osoitteet → kanoninen muoto.
  useEffect(() => {
    const canonical = routeHref(currentRoute(), BASE);
    if (!sameUrl(canonical)) {
      window.history.replaceState(window.history.state, '', canonical + window.location.hash);
    }
  }, []);

  useEffect(() => {
    const onPop = () => setNav((n) => ({ route: currentRoute(), visit: n.visit + 1 }));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title =
      route.view === 'plan'
        ? `${route.model.name} – RakennusApp`
        : route.view === 'catalog'
          ? 'Rakennusohjeet – RakennusApp'
          : 'RakennusApp';
  }, [route]);

  const navigate = (to: Route, e?: MouseEvent<HTMLAnchorElement>) => {
    if (e) {
      if (!isPlainClick(e)) return;
      e.preventDefault();
    }
    const href = routeHref(to, BASE);
    if (to.view === 'catalog' && route.view === 'catalog') {
      // Suodattimen vaihto ei luo uutta historiamerkintää.
      window.history.replaceState(window.history.state, '', href);
      setNav((n) => ({ ...n, route: to }));
      return;
    }
    if (sameUrl(href)) return;
    const state: HistoryState = { from: route.view };
    window.history.pushState(state, '', href);
    setNav((n) => ({ route: to, visit: n.visit + 1 }));
    window.scrollTo(0, 0);
  };

  /** Ohjesivun paluulinkki: katalogista tultaessa palataan historiassa (suodatin ja vieritys säilyvät). */
  const backToCatalog = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isPlainClick(e) && (window.history.state as HistoryState | null)?.from === 'catalog') {
      e.preventDefault();
      window.history.back();
      return;
    }
    navigate({ view: 'catalog', category: null }, e);
  };

  // Etusivun rajapinta (HomePage tulee omassa haarassaan).
  const openCatalog = (category?: string) => {
    const id = CATEGORIES.find((c) => c.id === category)?.id ?? categoryBySlug(category ?? null);
    navigate({ view: 'catalog', category: id });
  };
  const openModel = (modelId: string) => {
    const model = MODELS.find((m) => m.id === modelId);
    if (model) navigate({ view: 'plan', model, values: defaultValues(model) });
  };

  if (route.view === 'plan') {
    return (
      <PlanPage
        key={visit}
        model={route.model}
        initialValues={route.values}
        base={BASE}
        onNavigate={navigate}
        onBack={backToCatalog}
      />
    );
  }

  return (
    <div className="app">
      <TopBar current={route} onNavigate={navigate} base={BASE} />
      {route.view === 'catalog' ? (
        <CatalogPage
          category={route.category}
          onFilter={(category: Category | null) => navigate({ view: 'catalog', category })}
          onNavigate={navigate}
          base={BASE}
        />
      ) : (
        <HomePlaceholder onOpenCatalog={openCatalog} onOpenModel={openModel} />
      )}
      <footer className="footer">
        Kaikki ohjeet ovat ilmaisia. Mitat millimetreinä — mittaa kahdesti, sahaa kerran.
      </footer>
    </div>
  );
}

/**
 * Väliaikainen etusivu. Korvataan komponentilla `src/pages/HomePage.tsx`:
 * `<HomePage models={MODELS} onOpenCatalog={openCatalog} onOpenModel={openModel} />`.
 */
function HomePlaceholder({
  onOpenCatalog,
  onOpenModel,
}: {
  onOpenCatalog: (category?: string) => void;
  onOpenModel: (modelId: string) => void;
}) {
  return (
    <main className="home-placeholder">
      <h1>Rakenna omilla mitoillasi.</h1>
      <p className="lead">
        Säädä mitat, ja ohje laskee sahauslistan, ostoslistan, ruuvit ja työvaiheet puolestasi.
      </p>
      <div className="home-actions">
        <button type="button" className="btn btn-primary" onClick={() => onOpenCatalog()}>
          Selaa rakennusohjeita →
        </button>
        {MODELS[0] && (
          <button type="button" className="btn" onClick={() => onOpenModel(MODELS[0].id)}>
            Avaa {MODELS[0].name.toLocaleLowerCase('fi-FI')}
          </button>
        )}
      </div>
    </main>
  );
}
