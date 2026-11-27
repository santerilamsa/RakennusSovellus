import type { ShoppingList } from '../core/types';
import { useT } from '../i18n';

export function ShoppingListPanel({ list }: { list: ShoppingList }) {
  const { m, fmt, pcs } = useT();
  if (list.lines.length === 0) {
    return <p className="empty">{m.shopping.empty}</p>;
  }
  const groups = [
    { kind: 'lumber' as const, title: m.shopping.lumber },
    { kind: 'fastener' as const, title: m.shopping.fasteners },
  ];
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>{m.shopping.item}</th>
            <th className="num">{m.shopping.qty}</th>
            <th className="num">{m.shopping.unitPrice}</th>
            <th className="num">{m.shopping.total}</th>
          </tr>
        </thead>
        {groups.map((g) => {
          const lines = list.lines.filter((l) => l.kind === g.kind);
          if (lines.length === 0) return null;
          return (
            <tbody key={g.kind}>
              <tr className="group-row">
                <th colSpan={4}>{g.title}</th>
              </tr>
              {lines.map((l) => (
                <tr key={`${l.kind}-${l.itemId}-${l.label}`}>
                  <td>{l.label}</td>
                  <td className="num">{pcs(l.quantity)}</td>
                  <td className="num">{fmt.eur(l.unitPrice)}</td>
                  <td className="num">{fmt.eur(l.total)}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
        <tfoot>
          <tr>
            <th colSpan={3}>{m.shopping.grandTotal}</th>
            <td className="num total">{fmt.eur(list.total)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="note">{m.shopping.note}</p>
    </div>
  );
}
