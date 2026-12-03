import { describe, it, expect } from 'vitest';
import {
  licenseCompatibility, licensesCompatible, lineageMatch, tagOverlap,
  lineageScore, isConflictingPair, sharedLineage,
} from '../src/core/provenance';
import { REGISTRY, getAsset } from '../src/core/assets';
import type { Provenance } from '../src/core/types';

const prov = (over: Partial<Provenance>): Provenance => ({
  author: 'A', license: 'MIT', source: 's', version: 'v1.0.0', tags: [], lineage: 'pixel-art', ...over,
});

describe('licenseCompatibility', () => {
  it('identical licenses are compatible', () => {
    expect(licenseCompatibility('MIT', 'MIT')).toBe('compatible');
    expect(licenseCompatibility('GPL-3.0', 'GPL-3.0')).toBe('compatible');
  });
  it('permissive vs permissive compatible', () => {
    expect(licenseCompatibility('MIT', 'Apache-2.0')).toBe('compatible');
    expect(licenseCompatibility('CC0', 'MIT')).toBe('compatible');
  });
  it('copyleft vs copyleft compatible', () => {
    expect(licenseCompatibility('GPL-3.0', 'CC-BY-SA-4.0')).toBe('compatible');
  });
  it('GPL vs MIT is a conflict', () => {
    expect(licenseCompatibility('GPL-3.0', 'MIT')).toBe('conflict');
    expect(licenseCompatibility('MIT', 'GPL-3.0')).toBe('conflict');
  });
  it('GPL vs CC-BY-4.0 needs attribution', () => {
    expect(licenseCompatibility('GPL-3.0', 'CC-BY-4.0')).toBe('compatible-with-attribution');
  });
  it('licensesCompatible mirrors conflict', () => {
    expect(licensesCompatible('GPL-3.0', 'MIT')).toBe(false);
    expect(licensesCompatible('MIT', 'Apache-2.0')).toBe(true);
  });
});

describe('lineage rules', () => {
  it('lineageMatch requires same lineage', () => {
    expect(lineageMatch(prov({ lineage: 'pixel-art' }), prov({ lineage: 'pixel-art' }))).toBe(true);
    expect(lineageMatch(prov({ lineage: 'pixel-art' }), prov({ lineage: 'voxel' }))).toBe(false);
  });
  it('tagOverlap returns shared tags', () => {
    expect(tagOverlap(prov({ tags: ['a', 'b'] }), prov({ tags: ['b', 'c'] }))).toEqual(['b']);
  });
  it('lineageScore rewards lineage, tags, author', () => {
    const a = prov({ lineage: 'pixel-art', tags: ['hero'], author: 'A' });
    const b = prov({ lineage: 'pixel-art', tags: ['hero'], author: 'A' });
    expect(lineageScore(a, b)).toBe(4);
    const c = prov({ lineage: 'voxel', tags: [], author: 'B' });
    expect(lineageScore(a, c)).toBe(0);
  });
});

describe('asset-level helpers', () => {
  it('isConflictingPair detects GPL vs MIT', () => {
    const gpl = REGISTRY.find((a) => a.provenance.license === 'GPL-3.0')!;
    const mit = REGISTRY.find((a) => a.provenance.license === 'MIT')!;
    expect(isConflictingPair(gpl, mit)).toBe(true);
  });
  it('sharedLineage returns common lineage or null', () => {
    const same = REGISTRY.filter((a) => a.provenance.lineage === 'pixel-art').slice(0, 2);
    if (same.length === 2) expect(sharedLineage(same)).toBe('pixel-art');
    expect(sharedLineage([REGISTRY[0], REGISTRY[1]])).toBeNull();
    expect(sharedLineage([REGISTRY[0]])).toBeNull();
  });
  it('getAsset still works (registry untouched)', () => {
    expect(getAsset('sprite-0')?.id).toBe('sprite-0');
  });
});
