import { describe, it, expect } from 'vitest';
import { buildHudModel, buildSummaryModel, inventoryNames } from '../src/ui/hud';
import { createRun, step } from '../src/core/run';

describe('hud', () => {
  it('builds hud model from state', () => {
    const s = createRun(7);
    const m = buildHudModel(s);
    expect(m.floor).toBe(1);
    expect(m.hp).toBe(20);
    expect(m.status).toBe('playing');
  });
  it('builds summary model with lines', () => {
    const s = createRun(7);
    const m = buildSummaryModel(s);
    expect(m.lines.length).toBeGreaterThan(0);
    expect(m.provenanceScore).toBe(0);
  });
  it('inventoryNames returns ids for unknown', () => {
    const s = { ...createRun(7), inventory: ['nope'] };
    expect(inventoryNames(s)).toEqual(['nope']);
  });
  it('hud reflects inspected count', () => {
    let s = createRun(7);
    s = step(s, { type: 'inspect' });
    const m = buildHudModel(s);
    expect(m.inspectedCount).toBe(1);
  });
});
