import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ProjectModel } from '../core/types';
import { MODELS } from '../models';
import { HomePage } from './HomePage';

type AnyProps = { children?: ReactNode; onClick?: () => void; [k: string]: unknown };

/**
 * Avaa elementtipuun ilman DOMia: funktiokomponentit kutsutaan suoraan
 * (etusivun komponentit eivät käytä hookeja), ja palautetaan painikkeet tekstineen.
 */
function collectButtons(node: ReactNode): { text: string; onClick: () => void }[] {
  const buttons: { text: string; onClick: () => void }[] = [];

  const expand = (n: ReactNode): ReactNode => {
    if (Array.isArray(n)) return n.map(expand);
    if (!isValidElement(n)) return n;
    const el = n as ReactElement<AnyProps>;
    if (typeof el.type === 'function') {
      return expand((el.type as (p: AnyProps) => ReactNode)(el.props));
    }
    return { ...el, props: { ...el.props, children: expand(el.props.children) } } as ReactElement<AnyProps>;
  };

  const text = (n: ReactNode): string => {
    if (typeof n === 'string' || typeof n === 'number') return String(n);
    if (Array.isArray(n)) return n.map(text).join('');
    if (isValidElement(n)) return text((n as ReactElement<AnyProps>).props.children);
    return '';
  };

  const walk = (n: ReactNode) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!isValidElement(n)) return;
    const el = n as ReactElement<AnyProps>;
    if (el.type === 'button' && el.props.onClick) {
      buttons.push({ text: text(el.props.children).replace(/\s+/g, ' ').trim(), onClick: el.props.onClick });
    }
    walk(el.props.children);
  };

  walk(expand(node));
  return buttons;
}

const setup = (models: ProjectModel[] = MODELS) => {
  const onOpenCatalog = vi.fn();
  const onOpenModel = vi.fn();
  const tree = HomePage({ models, onOpenCatalog, onOpenModel });
  return { tree, onOpenCatalog, onOpenModel, buttons: collectButtons(tree) };
};

const click = (buttons: ReturnType<typeof collectButtons>, label: string) => {
  const b = buttons.find((x) => x.text.startsWith(label));
  if (!b) throw new Error(`painiketta ei löydy: ${label}`);
  b.onClick();
};

describe('HomePage', () => {
  it('renderöi pääosiot ja esittelyssä olevat ohjeet', () => {
    const html = renderToStaticMarkup(<HomePage models={MODELS} onOpenCatalog={() => {}} onOpenModel={() => {}} />);
    expect(html).toContain('Rakenna omilla');
    expect(html).toContain('Näin se toimii');
    expect(html).toContain('Mitä saat');
    expect(html).toContain('Sahausoptimointi');
    expect(html).not.toContain('<footer');
    expect(html).not.toContain('home-kicker');
    for (const m of MODELS.slice(0, 3)) {
      expect(html).toContain(m.name);
      expect(html).toContain(m.params[0].label);
    }
    // isometrinen piirros syntyy mallin osista
    expect(html).toContain('home-iso-top');
  });

  it('pääpainike avaa katalogin ilman kategoriaa', () => {
    const { buttons, onOpenCatalog } = setup();
    click(buttons, 'Selaa rakennusohjeita');
    expect(onOpenCatalog).toHaveBeenCalledWith();
  });

  it('kategoriapikavalinnat käyttävät ääkkösettömiä tunnuksia', () => {
    const { buttons, onOpenCatalog } = setup();
    const expected: [string, string][] = [
      ['Työpaja', 'tyopaja'],
      ['Säilytys', 'sailytys'],
      ['Piha', 'piha'],
      ['Puutarha', 'puutarha'],
      ['Lapset', 'lapset'],
    ];
    for (const [label, id] of expected) {
      onOpenCatalog.mockClear();
      click(buttons, label);
      expect(onOpenCatalog).toHaveBeenCalledWith(id);
    }
  });

  it('ohjekortti avaa mallin tunnuksella', () => {
    const { buttons, onOpenModel } = setup();
    click(buttons, 'Avaa ohje');
    expect(onOpenModel).toHaveBeenCalledWith(MODELS[0].id);
  });

  it('toimii ilman malleja ja kestää rikkinäisen mallin', () => {
    expect(renderToStaticMarkup(<HomePage models={[]} onOpenCatalog={() => {}} onOpenModel={() => {}} />)).toContain(
      'Ohjeita lisätään pian',
    );
    const broken: ProjectModel = {
      ...MODELS[0],
      id: 'rikki',
      build: () => {
        throw new Error('rikki');
      },
    };
    const html = renderToStaticMarkup(<HomePage models={[broken]} onOpenCatalog={() => {}} onOpenModel={() => {}} />);
    expect(html).toContain('home-iso-fallback');
  });
});
