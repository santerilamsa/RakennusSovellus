import { lazy, Suspense, useEffect, useState, type MouseEvent } from 'react';
import { categoryBySlug, CATEGORIES } from './catalog';
import { CatalogPage } from './components/CatalogPage';
import { LoadErrorBoundary } from './components/LoadErrorBoundary';
import { clearReloadFlag } from './components/reloadOnce';
import { TopBar } from './components/TopBar';
import { HomePage } from './pages/HomePage';
import type { Category } from './core/types';
import { useT } from './i18n';
import { defaultValues, localizeModel, MODELS, modelsFor } from './models';
import { parseRoute, routeHref, type Route } from './route';

// Reititin. Reitit ja URL-muodot on kuvattu tiedostossa src/route.ts.

const BASE = import.meta.env.BASE_URL;

// Ohjesivu (3D-näkymä, @react-three/fiber + drei) ladataan omana pakettinaan, jotta
// etusivu ja katalogi aukeavat nopeammin. Paketti esiladataan taustalla etusivun jälkeen.
// Onnistunut lataus nollaa latausvirheen uudelleenlatauslipun (ks. reloadOnce.ts).
const loadPlanPage = () =>
  import('./components/PlanPage').then((mod) => {
    clearReloadFlag();
    return mod;
  });
const PlanPage = lazy(() => loadPlanPage().then((mod) => ({ default: mod.PlanPage })));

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
  const { lang, m, t } = useT();

  // Esiladataan ohjesivun paketti, kun selain on joutilas, jotta mallin avaus on heti valmis.
  useEffect(() => {
    const preload = () => void loadPlanPage().catch(() => {});
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(preload, 1500);
    return () => clearTimeout(id);
  }, []);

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
        ? t(m.app.titlePlan, { name: localizeModel(route.model, lang).name })
        : route.view === 'catalog'
          ? m.app.titleCatalog
          : m.app.name;
  }, [route, lang, m, t]);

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

  // Etusivun napit: kategoria voi olla id (workshop) tai slug (tyopaja).
  const openCatalog = (category?: string) => {
    const id = CATEGORIES.find((c) => c.id === category)?.id ?? categoryBySlug(category ?? null);
    navigate({ view: 'catalog', category: id });
  };
  const openModel = (modelId: string) => {
    const model = MODELS.find((m) => m.id === modelId);
    if (model) navigate({ view: 'plan', model, values: defaultValues(model) });
  };

  if (route.view === 'plan') {
    // Kielen vaihto vaihtaa vain mallin tekstit: key ei muutu, joten käyttäjän mitat säilyvät.
    return (
      <LoadErrorBoundary messages={m.loadError}>
        <Suspense fallback={null}>
          <PlanPage
            key={visit}
            model={localizeModel(route.model, lang)}
            initialValues={route.values}
            base={BASE}
            onNavigate={navigate}
            onBack={backToCatalog}
          />
        </Suspense>
      </LoadErrorBoundary>
    );
  }

  return (
    <>
      <TopBar current={route} onNavigate={navigate} base={BASE} />
      {route.view === 'catalog' ? (
        <div className="app">
          <CatalogPage
            category={route.category}
            onFilter={(category: Category | null) => navigate({ view: 'catalog', category })}
            onNavigate={navigate}
            base={BASE}
          />
        </div>
      ) : (
        <HomePage lang={lang} models={modelsFor(lang)} onOpenCatalog={openCatalog} onOpenModel={openModel} />
      )}
    </>
  );
}
