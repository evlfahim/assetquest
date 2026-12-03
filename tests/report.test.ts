import { describe, it, expect } from 'vitest';
import { createRun } from '../src/core/run';
import { buildReportModel, loadBestRuns, recordBestRun } from '../src/ui/report';

function memStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
}

describe('report', () => {
  it('builds a report model with lines and relics', () => {
    let s = createRun(42);
    s = { ...s, status: 'playing', inspected: ['sprite-0'], inventory: ['sprite-0'], provenanceScore: 10, floor: 3 };
    const model = buildReportModel(s, []);
    expect(model.lines.length).toBeGreaterThan(0);
    expect(model.relics).toContain('Sprite 1');
    expect(model.inspectedLineages.length).toBeGreaterThan(0);
  });

  it('records best runs sorted by score, capped at 5', () => {
    const st = memStorage();
    for (let i = 0; i < 7; i++) recordBestRun(st, { score: i * 10, floor: i + 1, inspectedCount: 1, lineageCoverage: 1 });
    const runs = loadBestRuns(st);
    expect(runs.length).toBe(5);
    expect(runs[0].score).toBe(60);
  });

  it('migrates legacy single-object best run', () => {
    const st = memStorage();
    st.setItem('assetquest.best.v1', JSON.stringify({ score: 5, floor: 2 }));
    const runs = loadBestRuns(st);
    expect(runs.length).toBe(1);
    expect(runs[0].score).toBe(5);
  });
});
