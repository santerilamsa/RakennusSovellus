import type { ProjectModel } from '../core/types';
import { useT } from '../i18n';
import { defaultValues } from '../models';
import { useThumbnail } from './thumbnails';
import './ModelThumbnail.css';

/**
 * Mallin 3D-pikkukuva oletusmitoilla <img>-elementtinä. Kaikki pikkukuvat piirretään yhdellä
 * jaetulla WebGL-rendererillä (ks. thumbnails.ts), joten näitä voi olla sivulla kuinka monta tahansa.
 * Täyttää vanhempansa; anna vanhemmalle koko ja tausta (esim. aspect-ratio: 4 / 3).
 */
export function ModelThumbnail({ model, alt }: { model: ProjectModel; alt?: string }) {
  const { m, t } = useT();
  const url = useThumbnail(`${model.id}:default`, () => model.build(defaultValues(model)));
  if (url) return <img className="model-thumb" src={url} alt={alt ?? t(m.viewer.thumbAlt, { name: model.name })} />;
  if (url === null) return <PlanIcon />;
  return <span className="model-thumb-loading" role="img" aria-label={m.viewer.thumbLoading} />;
}

/** Yleinen rakennelmakuvake: varakuva ja tulossa-korttien kuva. */
export function PlanIcon() {
  return (
    <svg className="model-thumb-icon" viewBox="0 0 64 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M8 18 32 8l24 10-24 10L8 18Z" />
        <path d="M8 18v6l24 10 24-10v-6" />
        <path d="M14 26v14m36-14v14M24 34v10m16-10v10" strokeLinecap="round" />
      </g>
    </svg>
  );
}
