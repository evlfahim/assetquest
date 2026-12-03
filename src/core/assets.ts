// Seeded asset registry — ~20 sprites/textures/levels with provenance metadata.
import type { Asset, AssetKind, License, Provenance } from './types';

// Deterministic PRNG (mulberry32)
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AUTHORS = ['A. Rivera', 'M. Chen', 'L. Okafor', 'S. Novak', 'J. Park', 'R. Delgado', 'T. Weiss', 'K. Tanaka'];
const SOURCES = ['itch.io', 'OpenGameArt', 'Kenney', 'Kenney.nl', 'OpenGameArt', 'itch.io', 'CC0 Vault', 'OpenGameArt'];
const LICENSES: License[] = ['CC0', 'MIT', 'Apache-2.0', 'GPL-3.0', 'CC-BY-4.0', 'CC-BY-SA-4.0'];
const LINEAGES = ['hand-painted', 'procedural', 'pixel-art', 'vector', 'voxel', 'retro-synth'];
const TAG_POOL = ['hero', 'enemy', 'tile', 'floor', 'wall', 'relic', 'hazard', 'ui', 'sky', 'ground', 'decor', 'boss'];

const KIND_COUNTS: Record<AssetKind, number> = { sprite: 9, texture: 6, level: 5 };

function makeProvenance(rng: () => number, kind: AssetKind): Provenance {
  const lineage = LINEAGES[Math.floor(rng() * LINEAGES.length)];
  const tags = [TAG_POOL[Math.floor(rng() * TAG_POOL.length)], lineage];
  if (kind === 'level') tags.push('floor');
  return {
    author: AUTHORS[Math.floor(rng() * AUTHORS.length)],
    license: LICENSES[Math.floor(rng() * LICENSES.length)],
    source: SOURCES[Math.floor(rng() * SOURCES.length)],
    version: `v${1 + Math.floor(rng() * 4)}.${Math.floor(rng() * 10)}.${Math.floor(rng() * 10)}`,
    tags: Array.from(new Set(tags)),
    lineage,
  };
}

export function buildRegistry(seed = 1337): Asset[] {
  const rng = mulberry32(seed);
  const assets: Asset[] = [];
  (Object.keys(KIND_COUNTS) as AssetKind[]).forEach((kind) => {
    for (let i = 0; i < KIND_COUNTS[kind]; i++) {
      const prov = makeProvenance(rng, kind);
      assets.push({
        id: `${kind}-${i}`,
        name: `${kind[0].toUpperCase()}${kind.slice(1)} ${i + 1}`,
        kind,
        provenance: prov,
        hue: Math.floor(rng() * 360),
        pattern: Math.floor(rng() * 8),
      });
    }
  });
  return assets;
}

export const REGISTRY: Asset[] = buildRegistry();

export function getAsset(id: string, registry: Asset[] = REGISTRY): Asset | undefined {
  return registry.find((a) => a.id === id);
}

export function assetsByKind(kind: AssetKind, registry: Asset[] = REGISTRY): Asset[] {
  return registry.filter((a) => a.kind === kind);
}

export function assetsByLineage(lineage: string, registry: Asset[] = REGISTRY): Asset[] {
  return registry.filter((a) => a.provenance.lineage === lineage);
}
