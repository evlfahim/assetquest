import { describe, it, expect } from 'vitest';
import { buildCardModel, createNav, handleKey, nextIndex } from '../src/ui/inspect';
import { REGISTRY, getAsset } from '../src/core/assets';

describe('inspect card model', () => {
  it('builds a complete card model', () => {
    const asset = getAsset('sprite-0')!;
    const m = buildCardModel(asset);
    expect(m.name).toBe(asset.name);
    expect(m.license).toBe(asset.provenance.license);
    expect(m.author).toBe(asset.provenance.author);
    expect(m.tags).toEqual(asset.provenance.tags);
    expect(m.lineage).toBe(asset.provenance.lineage);
  });

  it('covers every registry asset', () => {
    for (const a of REGISTRY) {
      const m = buildCardModel(a);
      expect(m.id).toBe(a.id);
      expect(m.tags.length).toBeGreaterThan(0);
    }
  });
});

describe('inspect navigation', () => {
  it('opens with E and closes with Escape', () => {
    let nav = createNav();
    let r = handleKey(nav, 'e', 5);
    expect(r.action).toBe('open');
    nav = r.nav;
    expect(nav.open).toBe(true);
    r = handleKey(nav, 'Escape', 5);
    expect(r.action).toBe('close');
    expect(r.nav.open).toBe(false);
  });

  it('wraps around with arrows', () => {
    let nav = { open: true, index: 0 };
    nav = handleKey(nav, 'ArrowUp', 3).nav;
    expect(nav.index).toBe(2);
    nav = handleKey(nav, 'ArrowDown', 3).nav;
    expect(nav.index).toBe(0);
  });

  it('Home/End jump', () => {
    let nav = { open: true, index: 1 };
    nav = handleKey(nav, 'End', 4).nav;
    expect(nav.index).toBe(3);
    nav = handleKey(nav, 'Home', 4).nav;
    expect(nav.index).toBe(0);
  });

  it('nextIndex handles empty list', () => {
    expect(nextIndex(0, 1, 0)).toBe(0);
  });
});
