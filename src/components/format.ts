const eur = new Intl.NumberFormat('fi-FI', { style: 'currency', currency: 'EUR' });
const num = new Intl.NumberFormat('fi-FI', { maximumFractionDigits: 1 });

export const formatEur = (v: number) => eur.format(v);
export const formatNum = (v: number) => num.format(v);
export const formatMm = (v: number) => `${num.format(v)} mm`;
/** 3600 → "3,6 m" */
export const formatM = (mm: number) => `${num.format(mm / 1000)} m`;
