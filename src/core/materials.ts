// Materiaali-, kiinnike- ja työkalukirjasto. Hinnat ovat suuntaa-antavia.
// Hinnat tarkistettu 16.12.2026 (puutavara K-Rauta, tarvikkeet Puuilo).
// 22 mm profiilien hinnat ovat vastaavan 21 mm höylälaudan (OM) hintoja.
// "arvio" = tuotteelle ei löytynyt hintaa.

export interface LumberProfile {
  id: string;
  label: string; // "48×98"
  thickness: number; // mm
  width: number; // mm
  kind: 'höylätty' | 'sahattu' | 'kestopuu';
  pricePerMeter: number;
}

export const PROFILES: LumberProfile[] = [
  { id: '22x45', label: '22×45', thickness: 22, width: 45, kind: 'höylätty', pricePerMeter: 1.35 }, // arvio
  { id: '22x70', label: '22×70', thickness: 22, width: 70, kind: 'höylätty', pricePerMeter: 2.1 }, // arvio
  { id: '22x95', label: '22×95', thickness: 22, width: 95, kind: 'höylätty', pricePerMeter: 2.9 },
  { id: '22x120', label: '22×120', thickness: 22, width: 120, kind: 'höylätty', pricePerMeter: 3.85 },
  { id: '22x145', label: '22×145', thickness: 22, width: 145, kind: 'höylätty', pricePerMeter: 4.35 }, // arvio
  { id: '22x195', label: '22×195', thickness: 22, width: 195, kind: 'höylätty', pricePerMeter: 5.85 }, // arvio
  { id: '28x95', label: '28×95', thickness: 28, width: 95, kind: 'höylätty', pricePerMeter: 2.9 }, // arvio
  { id: '42x42', label: '42×42', thickness: 42, width: 42, kind: 'höylätty', pricePerMeter: 2.65 }, // lähin koko 45×45
  { id: '48x48', label: '48×48', thickness: 48, width: 48, kind: 'höylätty', pricePerMeter: 1.7 },
  { id: '48x98', label: '48×98', thickness: 48, width: 98, kind: 'höylätty', pricePerMeter: 2.9 },
  { id: '48x148', label: '48×148', thickness: 48, width: 148, kind: 'höylätty', pricePerMeter: 4.4 },
];

/** Suomalaiset myyntipituudet: 3,0–6,0 m 30 cm välein. */
export const STOCK_LENGTHS: number[] = Array.from({ length: 11 }, (_, i) => 3000 + i * 300);

/** Sahanterän leikkausleveys. */
export const SAW_KERF = 3;

export interface Fastener {
  id: string;
  name: string; // "Puuruuvi 5×80"
  packSize: number;
  packPrice: number;
}

export const FASTENERS: Fastener[] = [
  { id: 'screw-4x40', name: 'Puuruuvi 4×40', packSize: 200, packPrice: 9.9 },
  { id: 'screw-4.5x50', name: 'Puuruuvi 4,5×50', packSize: 200, packPrice: 11.9 },
  { id: 'screw-5x80', name: 'Puuruuvi 5×80', packSize: 100, packPrice: 8.49 },
  { id: 'screw-6x120', name: 'Puuruuvi 6×120', packSize: 80, packPrice: 11.99 },
  { id: 'wall-plug-8', name: 'Yleistulppa 8 mm', packSize: 18, packPrice: 4.79 },
  { id: 'hinge-60', name: 'Sarana 60 mm', packSize: 2, packPrice: 4.49 },
  { id: 'lid-stay', name: 'Kannen tukivarsi', packSize: 1, packPrice: 9.9 }, // arvio
  { id: 'glue-wood', name: 'Puuliima D3 (750 ml)', packSize: 1, packPrice: 11.5 },
];

export interface Tool {
  id: string;
  name: string;
  optional?: boolean;
}

export const TOOLS: Tool[] = [
  { id: 'tape', name: 'Mittanauha' },
  { id: 'square', name: 'Kulmaviivain' },
  { id: 'pencil', name: 'Lyijykynä' },
  { id: 'circular-saw', name: 'Pyörösaha / sirkkeli' },
  { id: 'miter-saw', name: 'Jiirisaha', optional: true },
  { id: 'drill', name: 'Akkuporakone' },
  { id: 'bits', name: 'Ruuvikärjet (Torx)' },
  { id: 'clamps', name: 'Puristimet' },
  { id: 'sander', name: 'Hiomakone', optional: true },
  { id: 'level', name: 'Vesivaaka' },
  { id: 'torch', name: 'Kaasupoltin', optional: true },
  { id: 'wire-brush', name: 'Teräsharja', optional: true },
];

export const profileById = (id: string) => PROFILES.find((p) => p.id === id);
export const fastenerById = (id: string) => FASTENERS.find((f) => f.id === id);
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);
