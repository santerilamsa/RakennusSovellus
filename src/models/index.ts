import type { ParamValues, ProjectModel } from '../core/types';
import { tableModel } from './table';

export const MODELS: ProjectModel[] = [tableModel];

export const modelById = (id: string) => MODELS.find((m) => m.id === id);

export const defaultValues = (model: ProjectModel): ParamValues =>
  Object.fromEntries(model.params.map((p) => [p.id, p.default]));
