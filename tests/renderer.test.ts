import { describe, it, expect } from 'vitest';
import { render } from '../src/ui/renderer';
import { createRun } from '../src/core/run';

function mockCtx(w: number, h: number) {
  const calls: string[] = [];
  const ctx: any = {
    canvas: { width: w, height: h },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    fillRect: () => calls.push('fillRect'),
    strokeRect: () => calls.push('strokeRect'),
    beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {}, fill: () => {},
    fillText: () => calls.push('fillText'),
  };
  return { ctx, calls };
}

describe('renderer', () => {
  it('renders without throwing', () => {
    const state = createRun(7);
    const { ctx, calls } = mockCtx(640, 480);
    render(ctx, state, { time: 100 });
    expect(calls.length).toBeGreaterThan(0);
  });
  it('renders with inspected asset', () => {
    const state = { ...createRun(7), inspected: ['sprite-0'] };
    const { ctx } = mockCtx(640, 480);
    render(ctx, state, { inspectedAssetId: 'sprite-0', highContrast: true });
  });
});
