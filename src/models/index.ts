import type { ParamValues, ProjectModel } from "../core/types";
import { LANGS, type Lang } from "../i18n/lang";
import { createTableModel } from "./table";
import { createChairModel } from "./chair";
import { createCoffeeTableModel } from "./coffeeTable";
import { createOutdoorChairModel } from "./outdoorChair";
import { createPicnicTableModel } from "./picnicTable";
import { createStorageChestModel } from "./storageChest";
import { createStorageShelfModel } from "./storageShelf";
import { createCubeShelfModel } from "./cubeShelf";
import { createStepShelfModel } from "./stepShelf";
import { createWallBarModel } from "./wallBar";
import { createWallShelfModel } from "./wallShelf";
import { createWorkbenchModel } from "./workbench";
import { createSawhorseModel } from "./sawhorse";
import { createToolBoardModel } from "./toolBoard";
import { createToolboxModel } from "./toolbox";
import { createPlanterModel } from "./planter";
import { createCompostBinModel } from "./compostBin";
import { createTrellisModel } from "./trellis";
import { createPlantStandModel } from "./plantStand";
import { createKidsChairModel } from "./kidsChair";
import { createKidsTableModel } from "./kidsTable";
import { createSandboxModel } from "./sandbox";
import { createToyBoxModel } from "./toyBox";
import { createNightstandModel } from "./nightstand";
import { createTvStandModel } from "./tvStand";
import { createEntryBenchModel } from "./entryBench";
import { createOutdoorBenchModel } from "./outdoorBench";
import { createFirewoodRackModel } from "./firewoodRack";
import { createBirdFeederModel } from "./birdFeeder";

/** Mallien tehtaat: kieli vaikuttaa vain teksteihin, ei laskentaan. */
const FACTORIES: ((lang: Lang) => ProjectModel)[] = [
  createTableModel,
  createCoffeeTableModel,
  createChairModel,
  createNightstandModel,
  createTvStandModel,
  createEntryBenchModel,
  createOutdoorChairModel,
  createPicnicTableModel,
  createOutdoorBenchModel,
  createFirewoodRackModel,
  createBirdFeederModel,
  createWallBarModel,
  createWallShelfModel,
  createStorageShelfModel,
  createCubeShelfModel,
  createStepShelfModel,
  createStorageChestModel,
  createWorkbenchModel,
  createSawhorseModel,
  createToolBoardModel,
  createToolboxModel,
  createPlanterModel,
  createCompostBinModel,
  createTrellisModel,
  createPlantStandModel,
  createKidsChairModel,
  createKidsTableModel,
  createSandboxModel,
  createToyBoxModel,
];

const BY_LANG = Object.fromEntries(
  LANGS.map((l) => [l, FACTORIES.map((f) => f(l))]),
) as Record<Lang, ProjectModel[]>;

/** Mallit valitulla kielellä. */
export const modelsFor = (lang: Lang): ProjectModel[] => BY_LANG[lang];

/** Suomenkieliset mallit (reititys ja testit: id:t ja parametrit ovat samat kaikilla kielillä). */
export const MODELS: ProjectModel[] = BY_LANG.fi;

export const modelById = (id: string, lang: Lang = "fi") =>
  BY_LANG[lang].find((m) => m.id === id);

/** Sama malli toisella kielellä (esim. reitin malli käyttöliittymän kielelle). */
export const localizeModel = (model: ProjectModel, lang: Lang): ProjectModel =>
  modelById(model.id, lang) ?? model;

export const defaultValues = (model: ProjectModel): ParamValues =>
  Object.fromEntries(model.params.map((p) => [p.id, p.default]));
