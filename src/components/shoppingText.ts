import type { ShoppingList } from '../core/types';
import type { I18n } from '../i18n';

/** Ostoslista pelkkänä tekstinä leikepöydälle tai jaettavaksi. */
export function shoppingText(list: ShoppingList, name: string, url: string, { m, t, fmt, pcs }: I18n): string {
  const out = [t(m.shopping.textTitle, { name })];
  for (const kind of ['lumber', 'fastener'] as const) {
    const lines = list.lines.filter((l) => l.kind === kind);
    if (lines.length === 0) continue;
    out.push('', kind === 'lumber' ? m.shopping.lumber : m.shopping.fasteners);
    for (const l of lines) {
      out.push(
        t(m.shopping.textLine, {
          label: l.label,
          qty: pcs(l.quantity),
          price: fmt.eur(l.unitPrice),
          total: fmt.eur(l.total),
        }),
      );
    }
  }
  out.push(
    '',
    ...(list.lumberTotal > 0 ? [`${m.shopping.lumber}: ${fmt.eur(list.lumberTotal)}`] : []),
    ...(list.fastenerTotal > 0 ? [`${m.shopping.fasteners}: ${fmt.eur(list.fastenerTotal)}`] : []),
    `${m.shopping.grandTotal}: ${fmt.eur(list.total)}`,
    '',
    m.shopping.textLink,
    url,
  );
  return out.join('\n');
}
