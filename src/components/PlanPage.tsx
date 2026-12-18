import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { categoryInfo } from '../catalog';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import type { ParamValues, ProjectModel } from '../core/types';
import { useT } from '../i18n';
import { defaultValues } from '../models';
import { routeHref } from '../route';
import { CutListPanel } from './CutListPanel';
import { FastenersToolsPanel } from './FastenersToolsPanel';
import { BuildMode } from './BuildMode';
import { ParamPanel } from './ParamPanel';
import { PrintSheet } from './PrintSheet';
import { ShoppingChecklist } from './ShoppingChecklist';
import { StepsPanel } from './StepsPanel';
import { TopBar, type NavigateFn } from './TopBar';
import { Viewer3D } from './Viewer3D';

type TabId = 'shopping' | 'cuts' | 'tools' | 'steps';

interface Props {
  model: ProjectModel;
  initialValues: ParamValues;
  base: string;
  onNavigate: NavigateFn;
  /** Paluulinkki katalogiin. */
  onBack: (e: MouseEvent<HTMLAnchorElement>) => void;
}

export function PlanPage({ model, initialValues, base, onNavigate, onBack }: Props) {
  const [values, setValues] = useState(initialValues);
  const [tab, setTab] = useState<TabId>('steps');
  const [stepIndex, setStepIndex] = useState(0);
  const [buildMode, setBuildMode] = useState(false);
  const { m, t, fmt, shoppingLabels } = useT();

  const result = useMemo(() => model.build(values), [model, values]);
  const plan = useMemo(() => optimizeCuts(result.parts), [result]);
  const shopping = useMemo(() => buildShoppingList(plan, result.fasteners, shoppingLabels), [plan, result, shoppingLabels]);

  // Pidä URL synkronissa, jotta mitoitetun ohjeen voi jakaa linkillä.
  useEffect(() => {
    const url = routeHref({ view: 'plan', model, values }, base) + window.location.hash;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      // Säilytä history.state, jotta paluu katalogiin osaa käyttää selaimen historiaa.
      window.history.replaceState(window.history.state, '', url);
    }
  }, [model, values, base]);

  const steps = result.steps;
  const activeStep = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const highlightPartIds = tab === 'steps' ? (steps[activeStep]?.highlightPartIds ?? []) : [];

  const setParam = (id: string, value: number) =>
    setValues((v) => ({ ...v, [id]: value }));

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'steps', label: m.plan.tabs.steps, count: steps.length },
    { id: 'shopping', label: m.plan.tabs.shopping, count: shopping.lines.length },
    { id: 'cuts', label: m.plan.tabs.cuts, count: plan.boards.length },
    { id: 'tools', label: m.plan.tabs.tools },
  ];

  const { width, height, depth } = result.overall;
  const category = categoryInfo(model.category);

  return (
    <>
      <TopBar current={{ view: 'plan', model, values }} onNavigate={onNavigate} base={base} />
      <div className="app">
        <a className="back-link" href={routeHref({ view: 'catalog', category: null }, base)} onClick={onBack}>
          {m.plan.back}
        </a>

        <section className="intro">
          <div>
            <span className="cat-tag" style={{ background: category.color }}>
              {m.categories[category.id].label}
            </span>
            <h1>{model.name}</h1>
            <p className="lead">{model.description}</p>
          </div>
          <div className="intro-side">
            <dl className="facts">
              <div>
                <dt>{m.plan.difficulty}</dt>
                <dd>
                  <span className={`difficulty d${model.difficulty}`} aria-label={`${model.difficulty}/3`}>
                    {[1, 2, 3].map((n) => (
                      <i key={n} className={n <= model.difficulty ? 'on' : undefined} />
                    ))}
                  </span>
                  {m.difficulty[model.difficulty]}
                </dd>
              </div>
              <div>
                <dt>{m.plan.overall}</dt>
                <dd>
                  {fmt.num(width)} × {fmt.num(depth)} × {fmt.mm(height)}
                </dd>
              </div>
              <div>
                <dt>{m.plan.cost}</dt>
                <dd>
                  {shopping.lines.length > 0 ? fmt.eur(shopping.lumberTotal) : '—'}
                  {shopping.fastenerTotal > 0 && (
                    <small>{t(m.plan.costFasteners, { price: fmt.eur(shopping.fastenerTotal) })}</small>
                  )}
                </dd>
              </div>
            </dl>
            <button type="button" className="btn" onClick={() => window.print()}>
              {m.plan.print}
            </button>
          </div>
        </section>

        <div className="workspace">
          <aside className="sidebar">
            <ParamPanel
              params={model.params}
              values={values}
              onChange={setParam}
              onReset={() => setValues(defaultValues(model))}
            />
          </aside>
          <section className="viewer-wrap" aria-label={m.plan.viewerLabel}>
            {/* Rakennustilan ollessa auki tätä näkymää ei piirretä: muuten sen kokoamisanimaatio
                jatkuisi taustalla ja vaihtaisi vaihetta käyttäjän alta (ja WebGL-konteksteja olisi kaksi). */}
            {!buildMode && (
              <Viewer3D
                result={result}
                highlightPartIds={highlightPartIds}
                activeStep={activeStep}
                onStepChange={setStepIndex}
                onAssembleStart={() => setTab('steps')}
                videoName={model.id}
                toolbarExtra={
                  steps.length > 0 && (
                    <button
                      type="button"
                      className="viewer3d__btn viewer3d__btn--accent"
                      title={m.buildMode.openTitle}
                      onClick={() => {
                        setTab('steps');
                        setBuildMode(true);
                      }}
                    >
                      {m.buildMode.open}
                    </button>
                  )
                }
              />
            )}
            {tab === 'steps' && steps[activeStep] && (
              <div className="viewer-caption">
                {t(m.plan.stepCaption, { n: activeStep + 1, title: steps[activeStep].title })}
              </div>
            )}
          </section>
        </div>

        <section className="panel details">
          <div className="tabs" role="tablist" aria-label={m.plan.sectionsLabel}>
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
            {tab === 'shopping' && (
              <ShoppingChecklist
                list={shopping}
                modelId={model.id}
                modelName={model.name}
                href={routeHref({ view: 'plan', model, values }, base)}
              />
            )}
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
      </div>
      <PrintSheet model={model} values={values} result={result} plan={plan} shopping={shopping} />
      {buildMode && (
        <BuildMode
          model={model}
          values={values}
          result={result}
          step={activeStep}
          onStepChange={setStepIndex}
          onClose={() => setBuildMode(false)}
        />
      )}
    </>
  );
}
