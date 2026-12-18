import type { BuildResult, CutPlan, ParamValues, ProjectModel, ShoppingList } from '../core/types';
import { useT } from '../i18n';
import { CutListPanel } from './CutListPanel';
import { FastenersToolsPanel } from './FastenersToolsPanel';
import { ShoppingListPanel } from './ShoppingListPanel';
import './PrintSheet.css';

interface Props {
  model: ProjectModel;
  values: ParamValues;
  result: BuildResult;
  plan: CutPlan;
  shopping: ShoppingList;
}

/** Koko ohje yhtenä tulosteena. Ruudulla piilossa, näkyy vain tulostettaessa (PrintSheet.css). */
export function PrintSheet({ model, values, result, plan, shopping }: Props) {
  const { m, t, fmt, pcs, toolName } = useT();
  const { width, height, depth } = result.overall;

  return (
    <article className="print-sheet">
      <header>
        <h1>{model.name}</h1>
        <dl className="print-facts">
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
                <small> {t(m.plan.costFasteners, { price: fmt.eur(shopping.fastenerTotal) })}</small>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {model.params.length > 0 && (
        <section>
          <h2>{m.params.title}</h2>
          <dl className="print-params">
            {model.params.map((p) => {
              const value = values[p.id] ?? p.default;
              return (
                <div key={p.id}>
                  <dt>{p.label}</dt>
                  <dd>{p.unit === 'mm' ? fmt.mm(value) : pcs(value)}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <section>
        <CutListPanel plan={plan} parts={result.parts} />
      </section>

      <section>
        <h2>{m.plan.tabs.shopping}</h2>
        <ShoppingListPanel list={shopping} />
      </section>

      <section>
        <FastenersToolsPanel fasteners={result.fasteners} toolIds={result.toolIds} />
      </section>

      {result.steps.length > 0 && (
        <section>
          <h2>{m.plan.tabs.steps}</h2>
          <ol className="print-steps">
            {result.steps.map((s, i) => (
              <li key={s.id}>
                <h3>
                  {i + 1}. {s.title}
                </h3>
                <p>{s.text}</p>
                {s.toolIds.length > 0 && (
                  <p className="print-step-tools">
                    <b>{m.steps.tools}</b> {s.toolIds.map(toolName).join(', ')}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
