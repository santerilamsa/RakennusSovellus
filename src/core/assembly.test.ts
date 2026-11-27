import { describe, expect, it } from 'vitest';
import { buildAssemblyPlan, pieceProgress, resultAt, stageAt, stageFrames, stageGather, PIECE_FLIGHT } from './assembly';
import type { Box, BuildResult, BuildStep, Part } from './types';
import { MODELS, defaultValues } from '../models';

const box = (y: number, sy = 20): Box => ({ x: 0, y, z: 0, sx: 50, sy, sz: 50 });

const part = (id: string, ys: number[]): Part => ({
  id,
  name: id,
  profileId: '48x48',
  length: 100,
  quantity: ys.length,
  placements: ys.map((y) => box(y)),
});

const step = (id: string, highlightPartIds: string[]): BuildStep => ({
  id,
  title: id,
  text: '',
  highlightPartIds,
  toolIds: [],
});

const result = (parts: Part[], steps: BuildStep[]): BuildResult => ({
  parts,
  fasteners: [],
  toolIds: [],
  steps,
  overall: { width: 100, height: 100, depth: 100 },
});

describe('buildAssemblyPlan', () => {
  const parts = [part('top', [500]), part('leg', [250, 250]), part('rail', [100])];
  const steps = [
    step('cut', ['top', 'leg', 'rail']),
    step('frame', ['leg', 'rail']),
    step('top', ['top', 'leg']),
    step('finish', ['top', 'leg', 'rail']),
  ];
  const plan = buildAssemblyPlan(result(parts, steps));

  it('ohittaa kaikkia osia koskevat vaiheet ja kokoaa osan ensimmäisessä maininnassa', () => {
    const stepOf = (id: string) => plan.pieces.filter((p) => p.partId === id).map((p) => p.stepIndex);
    expect(stepOf('leg')).toEqual([1, 1]);
    expect(stepOf('rail')).toEqual([1]);
    expect(stepOf('top')).toEqual([2]);
  });

  it('jokainen kappale on mukana täsmälleen kerran', () => {
    expect(plan.pieces).toHaveLength(4);
    const keys = new Set(plan.pieces.map((p) => `${p.partId}-${p.index}`));
    expect(keys.size).toBe(4);
  });

  it('vaiheen sisällä kappaleet tulevat alhaalta ylös', () => {
    const frame = plan.pieces.filter((p) => p.stepIndex === 1);
    expect(frame.map((p) => p.partId)).toEqual(['rail', 'leg', 'leg']);
    for (let i = 1; i < frame.length; i++) expect(frame[i].start).toBeGreaterThan(frame[i - 1].start);
  });

  it('vaiheet ovat peräkkäin ja kattavat koko keston', () => {
    expect(plan.stages).toHaveLength(4);
    expect(plan.stages[0].start).toBe(0);
    for (let i = 1; i < plan.stages.length; i++) expect(plan.stages[i].start).toBe(plan.stages[i - 1].end);
    expect(plan.stages[plan.stages.length - 1].end).toBe(plan.duration);
    for (const p of plan.pieces) {
      const st = plan.stages[p.stepIndex];
      expect(p.start).toBeGreaterThanOrEqual(st.start);
      expect(p.end).toBeLessThanOrEqual(st.end);
    }
  });

  it('kaikkia osia koskeva vaihe ei korosta mitään', () => {
    expect(plan.stages[0].highlightPartIds).toEqual([]);
    expect(plan.stages[3].highlightPartIds).toEqual([]);
    expect(plan.stages[1].highlightPartIds).toEqual(['leg', 'rail']);
  });

  it('mainitsematon osa kootaan viimeisessä vaiheessa', () => {
    const p = buildAssemblyPlan(result([part('a', [10]), part('b', [20])], [step('s1', ['a']), step('s2', ['a'])]));
    expect(p.pieces.find((x) => x.partId === 'b')!.stepIndex).toBe(1);
  });

  it('assemblesPartIds ohittaa korostuksen: tyhjä lista ei kokoa mitään', () => {
    const mark = { ...step('mark', ['a']), assemblesPartIds: [] };
    const p = buildAssemblyPlan(result([part('a', [10]), part('b', [20])], [mark, step('s2', ['a', 'b'])]));
    expect(p.pieces.every((x) => x.stepIndex === 1)).toBe(true);
    expect(p.stages[0].highlightPartIds).toEqual(['a']);
  });

  it('tasatilanteessa saman osan kappaleet pysyvät yhdessä kuvassa', () => {
    // Molempien osien alin kappale on lattialla, kappaleet lomittain korkeussuunnassa.
    const r = result([part('a', [100, 10, 300]), part('b', [200, 10, 400])], [step('s', ['a', 'b'])]);
    const frames = stageFrames(buildAssemblyPlan(r), 0);
    expect(frames.map((f) => [f.partId, f.count])).toEqual([
      ['a', 3],
      ['b', 3],
    ]);
  });

  it('toimii ilman vaiheita', () => {
    const p = buildAssemblyPlan(result([part('a', [10, 30])], []));
    expect(p.stages).toHaveLength(1);
    expect(p.pieces).toHaveLength(2);
    expect(p.duration).toBeGreaterThan(0);
  });

  it('monen kappaleen vaihe tiivistää tahtia', () => {
    const many = part('slat', Array.from({ length: 60 }, (_, i) => i * 10));
    const p = buildAssemblyPlan(result([many], [step('s', ['slat'])]));
    expect(p.duration).toBeLessThan(5);
  });
});

describe('stageAt ja pieceProgress', () => {
  const plan = buildAssemblyPlan(
    result([part('a', [10]), part('b', [20])], [step('s1', ['a']), step('s2', ['b'])]),
  );

  it('stageAt palauttaa käynnissä olevan vaiheen', () => {
    expect(stageAt(plan, 0)).toBe(0);
    expect(stageAt(plan, plan.stages[1].start + 0.01)).toBe(1);
    expect(stageAt(plan, plan.duration + 10)).toBe(1);
  });

  it('pieceProgress kulkee 0 → 1 ilman ylitystä', () => {
    const piece = plan.pieces[0];
    expect(pieceProgress(piece, piece.start - 1)).toBe(0);
    expect(pieceProgress(piece, piece.end + 1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 20; i++) {
      const v = pieceProgress(piece, piece.start + (PIECE_FLIGHT * i) / 20);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeLessThanOrEqual(1);
      prev = v;
    }
  });
});

describe('kaikki mallit', () => {
  for (const model of MODELS) {
    it(`${model.id}: kaikki kappaleet kootaan ja kesto on järkevä`, () => {
      const r = model.build(defaultValues(model));
      const plan = buildAssemblyPlan(r);
      const total = r.parts.reduce((n, p) => n + p.placements.length, 0);
      expect(plan.pieces).toHaveLength(total);
      expect(plan.stages).toHaveLength(r.steps.length);
      expect(plan.duration).toBeGreaterThan(3);
      expect(plan.duration).toBeLessThan(40);
      // Ainakin kaksi vaihetta tuo uusia kappaleita: muuten animaatio ei kerro mitään.
      expect(new Set(plan.pieces.map((p) => p.stepIndex)).size).toBeGreaterThanOrEqual(2);
    });
  }

  it('merkintävaihe ei kokoa osia, ja jakajallinen seinähylly kokoaa rungon runkovaiheessa', () => {
    for (const model of MODELS) {
      const r = model.build(defaultValues(model));
      const plan = buildAssemblyPlan(r);
      const mark = r.steps.findIndex((s) => s.id === 'mark');
      if (mark >= 0) expect(plan.pieces.filter((p) => p.stepIndex === mark), model.id).toHaveLength(0);
    }
    const shelf = MODELS.find((m) => m.id === 'wall-shelf')!;
    const width = shelf.params.find((p) => p.id === 'width')!.max;
    const v = { ...defaultValues(shelf), width };
    const r = shelf.build(v);
    expect(r.parts.some((p) => p.id === 'divider')).toBe(true);
    const plan = buildAssemblyPlan(r);
    const frame = r.steps.findIndex((s) => s.id === 'frame');
    expect(plan.pieces.some((p) => p.stepIndex === frame && p.partId === 'side')).toBe(true);
  });
});

describe('stageFrames, stageGather ja resultAt', () => {
  const parts = [part('top', [500]), part('leg', [250, 260, 250]), part('rail', [100, 300])];
  const steps = [
    step('cut', ['top', 'leg', 'rail']),
    step('frame', ['leg', 'rail']),
    step('top', ['top']),
    step('finish', ['top', 'leg', 'rail']),
  ];
  const r = result(parts, steps);
  const plan = buildAssemblyPlan(r);

  it('saman osan kappaleet ovat peräkkäin, yksi kuva per osa', () => {
    const frames = stageFrames(plan, 1);
    expect(frames.map((f) => [f.partId, f.count])).toEqual([
      ['rail', 2],
      ['leg', 3],
    ]);
    expect(frames[1].start).toBeGreaterThanOrEqual(frames[0].start);
    expect(frames[1].end).toBeGreaterThan(frames[0].end);
  });

  it('vaiheella ilman uusia kappaleita ei ole kuvia', () => {
    expect(stageFrames(plan, 0)).toEqual([]);
  });

  it('stageGather listaa uudet kappaleet tai vaiheen osat kokonaan', () => {
    expect(stageGather(plan, r, 1).map((g) => [g.part.id, g.count])).toEqual([
      ['leg', 3],
      ['rail', 2],
    ]);
    expect(stageGather(plan, r, 0).map((g) => [g.part.id, g.count])).toEqual([
      ['top', 1],
      ['leg', 3],
      ['rail', 2],
    ]);
  });

  it('resultAt näyttää vain paikalleen ehtineet kappaleet', () => {
    const f = stageFrames(plan, 1);
    const atRail = resultAt(plan, r, f[0].end);
    expect(atRail.parts.map((p) => [p.id, p.quantity])).toEqual([['rail', 2]]);
    for (const p of atRail.parts) expect(p.placements).toHaveLength(p.quantity);
    expect(resultAt(plan, r, 0).parts).toEqual([]);
    expect(resultAt(plan, r, plan.duration).parts).toHaveLength(3);
  });
});
