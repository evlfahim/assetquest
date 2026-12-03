import { describe, it, expect } from 'vitest';
import { AudioEngine, cueSpec, cueForEvent } from '../src/ui/audio';

describe('audio', () => {
  it('cueSpec returns tones', () => {
    expect(cueSpec('move').length).toBeGreaterThan(0);
    expect(cueSpec('inspect')[0].freq).toBeGreaterThan(0);
  });
  it('cueForEvent maps events', () => {
    expect(cueForEvent('hit')).toBe('hit');
  });
  it('engine plays without crashing with mock ctx', () => {
    const calls: string[] = [];
    const ctx = {
      currentTime: 0,
      destination: {},
      createOscillator: () => ({ type: 'sine' as OscillatorType, frequency: { value: 0 }, connect: () => {}, start: () => { calls.push('start'); }, stop: () => {} }),
      createGain: () => ({ gain: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }),
    };
    const eng = new AudioEngine(ctx);
    eng.play('inspect');
    expect(calls.length).toBeGreaterThan(0);
  });
  it('muted engine does not play', () => {
    const ctx = { currentTime: 0, destination: {}, createOscillator: () => ({ type: 'sine' as OscillatorType, frequency: { value: 0 }, connect: () => {}, start: () => { throw new Error('should not start'); }, stop: () => {} }), createGain: () => ({ gain: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }) };
    const eng = new AudioEngine(ctx);
    eng.setMuted(true);
    eng.play('move');
    expect(eng.isMuted()).toBe(true);
  });
});
