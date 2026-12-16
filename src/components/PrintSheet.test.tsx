import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { optimizeCuts } from '../core/cutOptimizer';
import { buildShoppingList } from '../core/shoppingList';
import { getI18n } from '../i18n';
import { defaultValues, MODELS } from '../models';
import { PrintSheet } from './PrintSheet';

describe('PrintSheet', () => {
  it.each(MODELS)('$id: tulosteessa on mitat ja kaikki vaiheet', (model) => {
    const values = defaultValues(model);
    const result = model.build(values);
    const plan = optimizeCuts(result.parts);
    const shopping = buildShoppingList(plan, result.fasteners, getI18n('fi').shoppingLabels);
    const html = renderToStaticMarkup(
      <PrintSheet model={model} values={values} result={result} plan={plan} shopping={shopping} />,
    );
    // Vertailu tekstinä: React koodaa HTML:ssä erikoismerkit entiteeteiksi.
    const text = (s: string) => renderToStaticMarkup(<>{s}</>);
    for (const p of model.params) expect(html).toContain(text(p.label));
    for (const step of result.steps) expect(html).toContain(text(step.text));
    for (const part of result.parts) expect(html).toContain(text(part.name));
    expect(html).not.toMatch(/<(button|input)\b/);
  });
});
