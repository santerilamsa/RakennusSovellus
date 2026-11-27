import type { JSX } from 'react';
import type { Box, Difficulty, ParamValues, ProjectModel } from '../core/types';
import { HammerIcon } from '../components/HammerIcon';
import './HomePage.css';

export interface HomePageProps {
  models: ProjectModel[];
  onOpenCatalog: (category?: string) => void;
  onOpenModel: (modelId: string) => void;
}

const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: 'Helppo', 2: 'Keskitaso', 3: 'Vaativa' };

/** Kategoriatunnukset ovat pieniä kirjaimia ilman ääkkösiä (käytetään reitityksessä). */
const HOME_CATEGORIES = [
  { id: 'tyopaja', label: 'Työpaja', hint: 'Työpöydät, pukit, telineet' },
  { id: 'sailytys', label: 'Säilytys', hint: 'Hyllyt, laatikot, kaapit' },
  { id: 'piha', label: 'Piha', hint: 'Penkit, pöydät, katokset' },
  { id: 'puutarha', label: 'Puutarha', hint: 'Kasvulaatikot, kompostit' },
  { id: 'lapset', label: 'Lapset', hint: 'Majat, hiekkalaatikot' },
] as const;

const FEATURED_COUNT = 3;

export function HomePage({ models, onOpenCatalog, onOpenModel }: HomePageProps): JSX.Element {
  const featured = models.slice(0, FEATURED_COUNT);
  const first = models[0];

  return (
    <div className="home">
      {/* ---- Hero ---- */}
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-text">
          <p className="home-kicker">Parametriset rakennusohjeet</p>
          <h1 id="home-title" className="home-title">
            Rakenna omilla <span>mitoillasi.</span>
          </h1>
          <p className="home-lead">
            Valitse ohje, syötä mitat juuri sinun tilaasi ja saat saman tien sahauslistan, ostoslistan,
            ruuvit ja vaiheittaiset työohjeet. Ruutupaperi ja laskin saavat jäädä laatikkoon.
          </p>
          <div className="home-actions">
            <button type="button" className="home-btn home-btn-primary" onClick={() => onOpenCatalog()}>
              Selaa rakennusohjeita
              <Arrow />
            </button>
            {first && (
              <button type="button" className="home-btn home-btn-ghost" onClick={() => onOpenModel(first.id)}>
                Kokeile heti: {first.name}
              </button>
            )}
          </div>
          <ul className="home-badges" aria-label="Lyhyesti">
            <li>Millimetrin tarkat mitat</li>
            <li>Suomalaiset myyntipituudet</li>
            <li>Ilmainen, ei rekisteröitymistä</li>
          </ul>
        </div>
        <HeroBlueprint />
      </section>

      {/* ---- Näin se toimii ---- */}
      <section className="home-section" aria-labelledby="home-how">
        <SectionHead id="home-how" eyebrow="Kolme askelta" title="Näin se toimii" />
        <ol className="home-steps">
          <li className="home-step">
            <StepIcon kind="pick" />
            <h3>Valitse ohje</h3>
            <p>Selaa ohjeita kategorioittain ja valitse rakennelma, jonka haluat tehdä.</p>
          </li>
          <li className="home-step">
            <StepIcon kind="measure" />
            <h3>Säädä mitat</h3>
            <p>Muuta pituutta, leveyttä ja korkeutta. Rakenne mitoittuu uudelleen samalla hetkellä.</p>
          </li>
          <li className="home-step">
            <StepIcon kind="list" />
            <h3>Rakenna listojen mukaan</h3>
            <p>Saat sahauslistan, ostoslistan, ruuvit, työkalut ja vaiheet valmiina työmaalle.</p>
          </li>
        </ol>
      </section>

      {/* ---- Mitä saat ---- */}
      <section className="home-section" aria-labelledby="home-features">
        <SectionHead id="home-features" eyebrow="Jokaisesta ohjeesta" title="Mitä saat" />
        <ul className="home-features">
          <Feature icon="saw" title="Sahausoptimointi">
            Osat sijoitellaan suomalaisiin myyntipituuksiin (3,0–6,0 m) niin, että hukka jää pieneksi.
            Terän leveyskin on laskettu mukaan.
          </Feature>
          <Feature icon="euro" title="Hinta-arvio">
            Ostoslista hintoineen: puutavara, ruuvit ja pakkauskoot. Tiedät budjetin ennen rautakauppaa.
          </Feature>
          <Feature icon="cube" title="3D-esikatselu">
            Pyöritä valmista rakennelmaa joka suunnasta. Vaiheohjeessa korostuvat juuri ne osat, joita
            työstät.
          </Feature>
          <Feature icon="link" title="Jaettava linkki">
            Mitat tallentuvat osoitteeseen. Lähetä linkki kaverille tai avaa se puhelimella suoraan
            työmaalla.
          </Feature>
        </ul>
      </section>

      {/* ---- Kategoriat ---- */}
      <section className="home-section" aria-labelledby="home-cats">
        <SectionHead id="home-cats" eyebrow="Pikavalinnat" title="Mitä olet rakentamassa?" />
        <ul className="home-cats">
          {HOME_CATEGORIES.map((c) => (
            <li key={c.id}>
              <button type="button" className="home-cat" onClick={() => onOpenCatalog(c.id)}>
                <CategoryIcon id={c.id} />
                <span className="home-cat-label">{c.label}</span>
                <span className="home-cat-hint">{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Esittelyssä ---- */}
      <section className="home-section" aria-labelledby="home-featured">
        <div className="home-featured-head">
          <SectionHead id="home-featured" eyebrow="Esittelyssä" title="Aloita näistä" />
          <button type="button" className="home-link" onClick={() => onOpenCatalog()}>
            Kaikki ohjeet <Arrow />
          </button>
        </div>
        {featured.length > 0 ? (
          <ul className="home-models">
            {featured.map((m) => (
              <li key={m.id}>
                <ModelCard model={m} onOpen={() => onOpenModel(m.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="home-empty">Ohjeita lisätään pian. Tervetuloa takaisin!</p>
        )}
      </section>

      {/* ---- Footer ---- */}
      <footer className="home-footer">
        <div className="home-footer-brand">
          <span className="home-footer-mark" aria-hidden="true">
            <HammerIcon size={22} />
          </span>
          <div>
            <strong>RakennusApp</strong>
            <p>Parametriset rakennusohjeet kotipuusepälle.</p>
          </div>
        </div>
        <nav className="home-footer-nav" aria-label="Alatunniste">
          <button type="button" className="home-footer-link" onClick={() => onOpenCatalog()}>
            Kaikki ohjeet
          </button>
          {HOME_CATEGORIES.slice(0, 3).map((c) => (
            <button key={c.id} type="button" className="home-footer-link" onClick={() => onOpenCatalog(c.id)}>
              {c.label}
            </button>
          ))}
        </nav>
        <p className="home-footer-note">
          Hinnat ovat suuntaa antavia arvioita. Tarkista mitat ja paikalliset määräykset ennen sahaamista.
        </p>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pienet osat
// ---------------------------------------------------------------------------

function SectionHead({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <header className="home-section-head">
      <p className="home-eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
    </header>
  );
}

function Arrow() {
  return (
    <svg className="home-arrow" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h11M11 5l5 5-5 5" />
    </svg>
  );
}

function Feature({ icon, title, children }: { icon: FeatureIconKind; title: string; children: string[] | string }) {
  return (
    <li className="home-feature">
      <FeatureIcon kind={icon} />
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </li>
  );
}

function ModelCard({ model, onOpen }: { model: ProjectModel; onOpen: () => void }) {
  const mmParams = model.params.filter((p) => p.unit === 'mm').slice(0, 3);
  const titleId = `home-model-${model.id}`;
  return (
    <article className="home-model" aria-labelledby={titleId}>
      <div className="home-model-visual">
        <IsoDrawing model={model} />
      </div>
      <div className="home-model-body">
        <div className="home-model-meta">
          <span className={`home-diff home-diff-${model.difficulty}`}>
            <span className="home-diff-pips" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= model.difficulty ? 'on' : undefined} />
              ))}
            </span>
            {DIFFICULTY_LABEL[model.difficulty]}
          </span>
          <span className="home-model-count">{model.params.length} säädettävää</span>
        </div>
        <h3 id={titleId}>{model.name}</h3>
        <p className="home-model-desc">{model.description}</p>
        {mmParams.length > 0 && (
          <ul className="home-model-params" aria-label="Säädettävät mitat">
            {mmParams.map((p) => (
              <li key={p.id}>
                <span>{p.label}</span>
                <b>
                  {fmt(p.min)}–{fmt(p.max)} mm
                </b>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="home-model-open" onClick={onOpen}>
          Avaa ohje <Arrow />
        </button>
      </div>
    </article>
  );
}

const fmt = (n: number) => n.toLocaleString('fi-FI');

// ---------------------------------------------------------------------------
// Isometrinen viivapiirros mallin osista (SVG, ei WebGL:ää)
// ---------------------------------------------------------------------------

const COS30 = Math.cos(Math.PI / 6);

/** Projektio: kamera +X/+Y/+Z -suunnassa. */
const proj = (x: number, y: number, z: number): [number, number] => [(x - z) * COS30, (x + z) * 0.5 - y];

interface Face {
  d: string;
  cls: 'top' | 'left' | 'right';
}

function boxFaces(b: Box): Face[] {
  const x0 = b.x - b.sx / 2,
    x1 = b.x + b.sx / 2;
  const y0 = b.y - b.sy / 2,
    y1 = b.y + b.sy / 2;
  const z0 = b.z - b.sz / 2,
    z1 = b.z + b.sz / 2;
  const path = (pts: [number, number, number][]) =>
    'M' + pts.map((p) => proj(...p).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
  return [
    { cls: 'left', d: path([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) },
    { cls: 'right', d: path([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]) },
    { cls: 'top', d: path([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]) },
  ];
}

/**
 * Onko laatikko a kokonaan b:n takana jollakin akselilla (kamera on +X/+Y/+Z-suunnassa)?
 * Toisiaan leikkaamattomille laatikoille tämä antaa oikean maalausjärjestyksen.
 */
function isBehind(a: Box, b: Box): boolean {
  const eps = 0.5;
  return (
    a.x + a.sx / 2 <= b.x - b.sx / 2 + eps ||
    a.y + a.sy / 2 <= b.y - b.sy / 2 + eps ||
    a.z + a.sz / 2 <= b.z - b.sz / 2 + eps
  );
}

/** Maalarin algoritmi: topologinen järjestys, tasatilanteissa keskipisteen syvyys. */
function depthSort(boxes: Box[]): Box[] {
  const rest = [...boxes].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z));
  const out: Box[] = [];
  while (rest.length > 0) {
    // Ensimmäinen laatikko, jonka takana ei ole mitään vielä piirtämätöntä.
    let i = rest.findIndex((a) => rest.every((b) => b === a || !(isBehind(b, a) && !isBehind(a, b))));
    if (i < 0) i = 0; // kehä (päällekkäiset laatikot): piirretään syvyysjärjestyksessä
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

interface Drawing {
  faces: Face[];
  viewBox: string;
  overall: { width: number; height: number; depth: number };
}

function buildDrawing(model: ProjectModel): Drawing | null {
  try {
    const values: ParamValues = Object.fromEntries(model.params.map((p) => [p.id, p.default]));
    const result = model.build(values);
    const boxes = result.parts.flatMap((p) => p.placements);
    if (boxes.length === 0) return null;
    const faces = depthSort(boxes).flatMap(boxFaces);
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const b of boxes) {
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            const [px, py] = proj(b.x + (sx * b.sx) / 2, b.y + (sy * b.sy) / 2, b.z + (sz * b.sz) / 2);
            minX = Math.min(minX, px);
            maxX = Math.max(maxX, px);
            minY = Math.min(minY, py);
            maxY = Math.max(maxY, py);
          }
    }
    const pad = Math.max(maxX - minX, maxY - minY) * 0.08;
    const viewBox = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad]
      .map((v) => v.toFixed(0))
      .join(' ');
    return { faces, viewBox, overall: result.overall };
  } catch {
    return null;
  }
}

function IsoDrawing({ model }: { model: ProjectModel }) {
  const drawing = buildDrawing(model);
  if (!drawing) {
    return (
      <svg className="home-iso" viewBox="0 0 100 70" aria-hidden="true">
        <path className="home-iso-fallback" d="M20 30 50 15 80 30 50 45Z M20 30v20l30 15V45 M80 30v20L50 65" />
      </svg>
    );
  }
  const { width, height, depth } = drawing.overall;
  return (
    <figure className="home-iso-wrap">
      <svg className="home-iso" viewBox={drawing.viewBox} role="img" aria-label={`Piirros: ${model.name}`}>
        {drawing.faces.map((f, i) => (
          <path key={i} d={f.d} className={`home-iso-${f.cls}`} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <figcaption className="home-iso-dims">
        {fmt(width)} × {fmt(depth)} × {fmt(height)} mm
      </figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Kuvitukset ja ikonit
// ---------------------------------------------------------------------------

function HeroBlueprint() {
  return (
    <div className="home-blueprint" aria-hidden="true">
      <svg viewBox="0 0 420 320">
        <defs>
          <pattern id="home-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" className="bp-grid" />
          </pattern>
        </defs>
        <rect width="420" height="320" fill="url(#home-grid)" />

        {/* Pöytä sivulta */}
        <g className="bp-wood">
          <rect x="60" y="100" width="280" height="16" rx="2" />
          <rect x="82" y="116" width="18" height="150" />
          <rect x="300" y="116" width="18" height="150" />
          <rect x="100" y="116" width="200" height="28" />
          <rect x="100" y="218" width="200" height="10" />
        </g>
        <g className="bp-grain">
          <path d="M70 106h70M160 110h90M265 105h65" />
          <path d="M91 130v40M91 190v50M309 140v60M309 215v35" />
        </g>
        <path className="bp-floor" d="M30 266H390" />

        {/* Mittaviivat */}
        <g className="bp-dim">
          <path d="M60 92V62M340 92V62M60 72H340" />
          <path d="M60 72l10-5v10zM340 72l-10-5v10z" className="bp-dim-head" />
          <path d="M348 100H382M326 266H382M372 100V266" />
          <path d="M372 100l-5 10h10zM372 266l-5-10h10z" className="bp-dim-head" />
        </g>
        <g className="bp-label">
          <rect x="168" y="60" width="64" height="24" rx="4" />
          <text x="200" y="77">
            1600
          </text>
          <rect x="350" y="171" width="44" height="24" rx="4" />
          <text x="372" y="188">
            750
          </text>
        </g>

        {/* Säätökahva */}
        <g className="bp-handle">
          <circle cx="340" cy="72" r="9" />
          <path d="M336 72h8M340 68v8" />
        </g>

        <text x="30" y="300" className="bp-caption">
          PUUPÖYTÄ · SIVUKUVA · MITAT MM
        </text>
      </svg>
    </div>
  );
}

function StepIcon({ kind }: { kind: 'pick' | 'measure' | 'list' }) {
  const paths: Record<typeof kind, string> = {
    pick: 'M5 5h14v14H5zM9 9h6M9 13h6M9 17h3',
    measure: 'M3 15l12-12 6 6-12 12zM8 10l2 2M11 7l2 2M14 4l1 1M5 13l1 1',
    list: 'M7 4h10v3H7zM5 6h2M17 6h2M5 6v15h14V6M9 12l2 2 4-4M9 18h6',
  };
  return (
    <span className="home-step-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={paths[kind]} />
      </svg>
    </span>
  );
}

type FeatureIconKind = 'saw' | 'euro' | 'cube' | 'link';

function FeatureIcon({ kind }: { kind: FeatureIconKind }) {
  const paths: Record<FeatureIconKind, string> = {
    saw: 'M3 9h14l4 4-4 4H3zM6 9v-3h5v3M7 17l1-2 1 2 1-2 1 2 1-2 1 2',
    euro: 'M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9',
    cube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
    link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  };
  return (
    <span className="home-feature-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={paths[kind]} />
      </svg>
    </span>
  );
}

function CategoryIcon({ id }: { id: (typeof HOME_CATEGORIES)[number]['id'] }) {
  const paths: Record<typeof id, string> = {
    // työpöytä ja ruuvipuristin
    tyopaja: 'M3 10h26v4H3zM5 14v12M27 14v12M5 21h22M20 6h6v4M23 6v-2',
    // hyllykkö
    sailytys: 'M6 4v24M26 4v24M6 10h20M6 17h20M6 24h20M10 7h4v3M17 13h6v4',
    // penkki
    piha: 'M4 14h24v3H4zM6 17v9M26 17v9M4 9h24M7 9v5M25 9v5',
    // kasvulaatikko ja taimi
    puutarha: 'M4 17h24v10H4zM4 22h24M16 17v-6M16 11c-4 0-6-3-6-6 4 0 6 2 6 6zM16 13c3 0 5-2 5-5-3 0-5 2-5 5z',
    // leikkimökki
    lapset: 'M5 14l11-9 11 9M8 12v15h16V12M13 27v-7h6v7M10 16h3v3h-3z',
  };
  return (
    <span className="home-cat-icon" aria-hidden="true">
      <svg viewBox="0 0 32 32">
        <path d={paths[id]} />
      </svg>
    </span>
  );
}
