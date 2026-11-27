import type { ParamValues, ProjectModel } from '../core/types';
import { LANGS, type Lang } from '../i18n/lang';
import { createTableModel } from './table';
import { createWallBarModel } from './wallBar';

/** Mallien tehtaat: kieli vaikuttaa vain teksteihin, ei laskentaan. */
const FACTORIES: ((lang: Lang) => ProjectModel)[] = [createTableModel, createWallBarModel];

const BY_LANG = Object.fromEntries(LANGS.map((l) => [l, FACTORIES.map((f) => f(l))])) as Record<
  Lang,
  ProjectModel[]
>;

/** Mallit valitulla kielellä. */
export const modelsFor = (lang: Lang): ProjectModel[] => BY_LANG[lang];

/** Suomenkieliset mallit (reititys ja testit: id:t ja parametrit ovat samat kaikilla kielillä). */
export const MODELS: ProjectModel[] = BY_LANG.fi;

export const modelById = (id: string, lang: Lang = 'fi') => BY_LANG[lang].find((m) => m.id === id);

/** Sama malli toisella kielellä (esim. reitin malli käyttöliittymän kielelle). */
export const localizeModel = (model: ProjectModel, lang: Lang): ProjectModel => modelById(model.id, lang) ?? model;

export const defaultValues = (model: ProjectModel): ParamValues =>
  Object.fromEntries(model.params.map((p) => [p.id, p.default]));
