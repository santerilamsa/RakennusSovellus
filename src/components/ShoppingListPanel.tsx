import type { ShoppingLine, ShoppingList } from '../core/types';
import { useT } from '../i18n';
import './ShoppingListPanel.css';

interface Props {
  list: ShoppingList;
  /** Rastit (ShoppingChecklist). Ilman näitä pelkkä taulukko, esim. tulosteessa. */
  isChecked?: (line: ShoppingLine) => boolean;
  onToggle?: (line: ShoppingLine) => void;
}

export function ShoppingListPanel({ list, isChecked, onToggle }: Props) {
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
      <table className={onToggle ? 'data-table shopping-table' : 'data-table'}>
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
              {lines.map((l) => {
                const checked = isChecked?.(l) ?? false;
                return (
                  <tr
                    key={`${l.kind}-${l.itemId}-${l.label}`}
                    className={onToggle ? (checked ? 'shopping-row bought' : 'shopping-row') : undefined}
                    // Koko rivi on painettava. Labelin klikkaukset hoitaa valintaruutu itse.
                    onClick={
                      onToggle &&
                      ((e) => {
                        if (!(e.target as Element).closest('label')) onToggle(l);
                      })
                    }
                  >
                    <td className="shopping-name">
                      {onToggle ? (
                        <label>
                          <input type="checkbox" checked={checked} onChange={() => onToggle(l)} />
                          <span>{l.label}</span>
                        </label>
                      ) : (
                        l.label
                      )}
                    </td>
                    <td className="num shopping-qty">{pcs(l.quantity)}</td>
                    <td className="num shopping-unit" data-label={m.shopping.unitPrice}>
                      {fmt.eur(l.unitPrice)}
                    </td>
                    <td className="num shopping-sum">{fmt.eur(l.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
        <tfoot>
          <tr className="subtotal">
            <th colSpan={3}>{m.shopping.lumber}</th>
            <td className="num">{fmt.eur(list.lumberTotal)}</td>
          </tr>
          <tr className="subtotal">
            <th colSpan={3}>{m.shopping.fasteners}</th>
            <td className="num">{fmt.eur(list.fastenerTotal)}</td>
          </tr>
          <tr>
            <th colSpan={3}>{m.shopping.grandTotal}</th>
            <td className="num total">{fmt.eur(list.total)}</td>
          </tr>
        </tfoot>
      </table>
      {list.lines.some((l) => l.kind === 'lumber') && <p className="note">{m.shopping.profileNote}</p>}
      <p className="note">{m.shopping.note}</p>
    </div>
  );
}
