import { useEffect, useMemo, useState } from 'react';
import { optimizeCuts } from './core/cutOptimizer';
import { buildShoppingList } from './core/shoppingList';
import type { Difficulty, ParamValues, ProjectModel } from './core/types';
import { CutListPanel } from './components/CutListPanel';
import { FastenersToolsPanel } from './components/FastenersToolsPanel';
import { formatEur } from './components/format';
import { ParamPanel } from './components/ParamPanel';
import { ShoppingListPanel } from './components/ShoppingListPanel';
import { StepsPanel } from './components/StepsPanel';
import { Viewer3D } from './components/Viewer3D';
import { MODELS, defaultValues } from './models';
import { readUrlState, toQueryString } from './urlState';

type TabId = 'shopping' | 'cuts' | 'tools' | 'steps';

const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: 'Helppo', 2: 'Keskitaso', 3: 'Vaativa' };

function initialState(): { model: ProjectModel; values: ParamValues } {
  return readUrlState(window.location.search, MODELS);
}

export default function App() {
  const [{ model, values }, setState] = useState(initialState);
  const [tab, setTab] = useState<TabId>('steps');
  const [stepIndex, setStepIndex] = useState(0);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);

  const result = useMemo(() => model.build(values), [model, values]);
  const plan = useMemo(() => optimizeCuts(result.parts), [result]);
  const shopping = useMemo(() => buildShoppingList(plan, result.fasteners), [plan, result]);

  // Pidä URL synkronissa, jotta mitoitetun ohjeen voi jakaa linkillä.
  useEffect(() => {
    const qs = toQueryString(model, values);
    const url = `${window.location.pathname}?${qs}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, '', url);
    }
  }, [model, values]);

  useEffect(() => {
    const onPop = () => setState(initialState());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(null), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const steps = result.steps;
  const activeStep = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const highlightPartIds = tab === 'steps' ? (steps[activeStep]?.highlightPartIds ?? []) : [];

  const setParam = (id: string, value: number) =>
    setState((s) => ({ ...s, values: { ...s.values, [id]: value } }));

  const selectModel = (id: string) => {
    const m = MODELS.find((x) => x.id === id);
    if (!m) return;
    setState({ model: m, values: defaultValues(m) });
    setStepIndex(0);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'steps', label: 'Vaiheet', count: steps.length },
    { id: 'shopping', label: 'Ostoslista', count: shopping.lines.length },
    { id: 'cuts', label: 'Sahauslista', count: plan.boards.length },
    { id: 'tools', label: 'Ruuvit ja työkalut' },
  ];

  const { width, height, depth } = result.overall;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ⊓
          </span>
          <span className="brand-name">RakennusApp</span>
        </div>
        <label className="model-select">
          <span className="visually-hidden">Rakennusohje</span>
          <select value={model.id} onChange={(e) => selectModel(e.target.value)}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary copy-btn" onClick={copyLink}>
          {copied === 'ok' ? '✓ Linkki kopioitu' : copied === 'fail' ? 'Kopiointi epäonnistui' : '🔗 Kopioi linkki'}
        </button>
      </header>

      <section className="intro">
        <div>
          <h1>{model.name}</h1>
          <p className="lead">{model.description}</p>
        </div>
        <dl className="facts">
          <div>
            <dt>Vaikeustaso</dt>
            <dd>
              <span className={`difficulty d${model.difficulty}`} aria-label={`${model.difficulty}/3`}>
                {[1, 2, 3].map((n) => (
                  <i key={n} className={n <= model.difficulty ? 'on' : undefined} />
                ))}
              </span>
              {DIFFICULTY_LABEL[model.difficulty]}
            </dd>
          </div>
          <div>
            <dt>Ulkomitat (P × L × K)</dt>
            <dd>
              {width} × {depth} × {height} mm
            </dd>
          </div>
          <div>
            <dt>Hinta-arvio</dt>
            <dd>{shopping.lines.length > 0 ? formatEur(shopping.total) : '—'}</dd>
          </div>
        </dl>
      </section>

      <div className="workspace">
        <aside className="sidebar">
          <ParamPanel
            params={model.params}
            values={values}
            onChange={setParam}
            onReset={() => setState({ model, values: defaultValues(model) })}
          />
        </aside>
        <section className="viewer-wrap" aria-label="3D-esikatselu">
          <Viewer3D result={result} highlightPartIds={highlightPartIds} />
          {tab === 'steps' && steps[activeStep] && (
            <div className="viewer-caption">
              Vaihe {activeStep + 1}: {steps[activeStep].title}
            </div>
          )}
        </section>
      </div>

      <section className="panel details">
        <div className="tabs" role="tablist" aria-label="Ohjeen osiot">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`tabpanel-${t.id}`}
              className={tab === t.id ? 'tab active' : 'tab'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.count !== undefined && t.count > 0 && <span className="tab-count">{t.count}</span>}
            </button>
          ))}
        </div>
        <div className="tab-panel" role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'shopping' && <ShoppingListPanel list={shopping} />}
          {tab === 'cuts' && <CutListPanel plan={plan} parts={result.parts} />}
          {tab === 'tools' && <FastenersToolsPanel fasteners={result.fasteners} toolIds={result.toolIds} />}
          {tab === 'steps' && (
            <StepsPanel
              steps={steps}
              active={activeStep}
              onSelect={(i) => setStepIndex(Math.max(0, Math.min(steps.length - 1, i)))}
            />
          )}
        </div>
      </section>

      <footer className="footer">
        Mitat millimetreinä. Hinnat ja määrät ovat arvioita — mittaa kahdesti, sahaa kerran.
      </footer>
    </div>
  );
}
