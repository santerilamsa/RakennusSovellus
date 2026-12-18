import { describe, expect, it } from 'vitest';
import type { ShoppingList } from '../core/types';
import { getI18n } from '../i18n';
import { shoppingText } from './shoppingText';

const list: ShoppingList = {
  lines: [
    { kind: 'lumber', itemId: '48x98@3600', label: '48×98 × 3,6 m', quantity: 3, unitPrice: 9.5, total: 28.5 },
    { kind: 'fastener', itemId: 'screw-5x80', label: 'Puuruuvi 5×80 (100 kpl)', quantity: 1, unitPrice: 12, total: 12 },
  ],
  total: 40.5,
  lumberTotal: 28.5,
  fastenerTotal: 12,
};
const url = 'https://example.test/ohjeet/table?length=1800';

/** Intl käyttää sitovia välilyöntejä: verrataan tavallisina. */
const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('shoppingText', () => {
  it('suomeksi: ryhmät, rivit, summa ja linkki', () => {
    expect(plain(shoppingText(list, 'Pöytä', url, getI18n('fi')))).toBe(
      [
        'Pöytä – ostoslista',
        '',
        'Puutavara',
        '- 48×98 × 3,6 m: 3 kpl à 9,50 € = 28,50 €',
        '',
        'Kiinnikkeet ja tarvikkeet',
        '- Puuruuvi 5×80 (100 kpl): 1 kpl à 12,00 € = 12,00 €',
        '',
        'Puutavara: 28,50 €',
        'Kiinnikkeet ja tarvikkeet: 12,00 €',
        'Yhteensä (arvio): 40,50 €',
        '',
        'Mitoitettu ohje:',
        url,
      ].join('\n'),
    );
  });

  it('englanniksi, ja tyhjä ryhmä jätetään pois', () => {
    const text = plain(shoppingText({ lines: [list.lines[0]], total: 28.5, lumberTotal: 28.5, fastenerTotal: 0 }, 'Table', url, getI18n('en')));
    expect(text).toContain('Table – shopping list');
    expect(text).toContain('3 pcs @ €9.50 = €28.50');
    expect(text).not.toContain('Fasteners');
  });
});
