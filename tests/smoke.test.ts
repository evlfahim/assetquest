import { describe, it, expect } from 'vitest';
import {
  REGISTRY,
  createRun,
  getFloor,
  step,
  runSummary,
  licenseCompatibility,
  lineageMatch,
  getAsset,
} from '../src/core';

describe('core plugin smoke test', () => {
  it('exposes a pure core API with no DOM dependency', () => {
    expect(REGISTRY.length).toBeGreaterThan(0);
    expect(typeof createRun).toBe('function');
    expect(typeof step).toBe('function');
  });

  it('drives a deterministic run via step()', () => {
    let state = createRun(42);
    expect(state.status).toBe('playing');
    state = step(state, { type: 'inspect' });
    expect(state.inspected.length).toBe(1);
    state = step(state, { type: 'move', dx: 1, dy: 0 });
    const floor = getFloor(state);
    expect(floor.width).toBeGreaterThan(0);
    const summary = runSummary(state);
    expect(summary.floorsCleared).toBe(0);
  });

  it('license/lineage rules work on registry assets', () => {
    const a = getAsset(REGISTRY[0].id)!;
    const b = getAsset(REGISTRY[1].id)!;
    expect(['compatible', 'compatible-with-attribution', 'conflict']).toContain(
      licenseCompatibility(a.provenance.license, b.provenance.license)
    );
    expect(typeof lineageMatch(a.provenance, b.provenance)).toBe('boolean');
  });
});
