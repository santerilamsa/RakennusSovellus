import { useEffect, useState } from 'react';
import type { ShoppingLine, ShoppingList } from '../core/types';
import { useT } from '../i18n';
import { ShoppingListPanel } from './ShoppingListPanel';
import { shoppingText } from './shoppingText';
import { isTicked, loadTicks, saveTicks, toggleTick, type Ticks } from './shoppingTicks';

interface Props {
  list: ShoppingList;
  modelId: string;
  modelName: string;
  /** Mitoitetun ohjeen polku (routeHref). */
  href: string;
}

/** Kaupassa käytettävä ostoslista: rastit, kopiointi ja jakaminen. */
export function ShoppingChecklist({ list, modelId, modelName, href }: Props) {
  const i18n = useT();
  const { m, t } = i18n;
  const [ticks, setTicks] = useState<Ticks>(() => loadTicks(modelId));
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!status) return;
    const id = setTimeout(() => setStatus(null), 4000);
    return () => clearTimeout(id);
  }, [status]);

  if (list.lines.length === 0) return <ShoppingListPanel list={list} />;

  const update = (next: Ticks) => {
    saveTicks(modelId, next);
    setTicks(next);
  };
  // Luetaan tallennetut uudelleen, ettei toisessa välilehdessä tehtyjä rasteja ylikirjoiteta.
  const toggle = (line: ShoppingLine) => update(toggleTick(loadTicks(modelId), line));
  const bought = list.lines.filter((l) => isTicked(ticks, l)).length;

  const text = () => shoppingText(list, modelName, new URL(href, window.location.origin).href, i18n);

  const copy = async () => {
    try {
      // Puuttuu suojaamattomissa yhteyksissä (http): virhe näytetään samalla tavalla.
      await navigator.clipboard.writeText(text());
      setStatus({ text: m.shopping.copied });
    } catch {
      setStatus({ text: m.shopping.copyFailed, error: true });
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: t(m.shopping.textTitle, { name: modelName }), text: text() });
    } catch (e) {
      // AbortError = käyttäjä sulki jakovalikon.
      if (!(e instanceof Error && e.name === 'AbortError')) setStatus({ text: m.shopping.shareFailed, error: true });
    }
  };

  return (
    <>
      <div className="shopping-actions">
        <button type="button" className="btn" onClick={copy}>
          {m.shopping.copy}
        </button>
        {canShare && (
          <button type="button" className="btn" onClick={share}>
            {m.shopping.share}
          </button>
        )}
        <button type="button" className="btn" disabled={bought === 0} onClick={() => update({})}>
          {m.shopping.clear}
        </button>
        <span className="shopping-progress">{t(m.shopping.bought, { n: bought, total: list.lines.length })}</span>
      </div>
      <p className={status?.error ? 'shopping-status error' : 'shopping-status'} role="status">
        {status?.text}
      </p>
      <ShoppingListPanel list={list} isChecked={(l) => isTicked(ticks, l)} onToggle={toggle} />
    </>
  );
}
