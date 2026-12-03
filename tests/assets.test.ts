import { describe, it, expect } from 'vitest';
import { REGISTRY, buildRegistry, getAsset, assetsByKind, assetsByLineage } from '../src/core/assets';

describe('asset registry', () => {
  it('builds ~20 assets with provenance', () => {
    expect(REGISTRY.length).toBeGreaterThanOrEqual(20);
    for (const a of REGISTRY) {
      expect(a.provenance.author).toBeTruthy();
      expect(a.provenance.license).toBeTruthy();
      expect(a.provenance.source).toBeTruthy();
      expect(a.provenance.version).toMatch(/^v\d+\.\d+\.\d+$/);
      expect(a.provenance.tags.length).toBeGreaterThan(0);
      expect(a.provenance.lineage).toBeTruthy();
    }
  });
  it('is deterministic for a fixed seed', () => {
    expect(buildRegistry(42)).toEqual(buildRegistry(42));
  });
  it('looks up assets and filters by kind/lineage', () => {
    const a = REGISTRY[0];
    expect(getAsset(a.id)?.id).toBe(a.id);
    expect(assetsByKind('sprite').every((x) => x.kind === 'sprite')).toBe(true);
    const lineage = a.provenance.lineage;
    expect(assetsByLineage(lineage).every((x) => x.provenance.lineage === lineage)).toBe(true);
  });
});
