// Provenance rules: license compatibility and lineage matching.
import type { Asset, License, Provenance } from './types';

// Licenses that are permissive (no copyleft obligations).
const PERMISSIVE: ReadonlySet<License> = new Set(['CC0', 'MIT', 'Apache-2.0', 'CC-BY-4.0']);

export type LicenseCompatibility = 'compatible' | 'compatible-with-attribution' | 'conflict';

// GPL vs MIT-style conflict: copyleft vs permissive is fine with attribution;
// GPL vs CC-BY-SA is compatible (both copyleft); GPL vs CC0 is fine;
// CC-BY-SA vs MIT is compatible-with-attribution; GPL vs GPL fine.
export function licenseCompatibility(a: License, b: License): LicenseCompatibility {
  if (a === b) return 'compatible';
  const aPermissive = PERMISSIVE.has(a);
  const bPermissive = PERMISSIVE.has(b);
  if (aPermissive && bPermissive) return 'compatible';
  if (!aPermissive && !bPermissive) return 'compatible';
  // one permissive, one copyleft
  if (a === 'GPL-3.0' && b === 'CC-BY-4.0') return 'compatible-with-attribution';
  if (b === 'GPL-3.0' && a === 'CC-BY-4.0') return 'compatible-with-attribution';
  if (a === 'GPL-3.0' && b === 'CC0') return 'compatible';
  if (b === 'GPL-3.0' && a === 'CC0') return 'compatible';
  if (a === 'CC-BY-SA-4.0' && b === 'MIT') return 'compatible-with-attribution';
  if (b === 'CC-BY-SA-4.0' && a === 'MIT') return 'compatible-with-attribution';
  if (a === 'CC-BY-SA-4.0' && b === 'Apache-2.0') return 'compatible-with-attribution';
  if (b === 'CC-BY-SA-4.0' && a === 'Apache-2.0') return 'compatible-with-attribution';
  // GPL vs MIT: risk/reward conflict
  if (a === 'GPL-3.0' && b === 'MIT') return 'conflict';
  if (b === 'GPL-3.0' && a === 'MIT') return 'conflict';
  return 'compatible-with-attribution';
}

export function licensesCompatible(a: License, b: License): boolean {
  return licenseCompatibility(a, b) !== 'conflict';
}

export function lineageMatch(a: Provenance, b: Provenance): boolean {
  return a.lineage === b.lineage;
}

export function tagOverlap(a: Provenance, b: Provenance): string[] {
  const setB = new Set(b.tags);
  return a.tags.filter((t) => setB.has(t));
}

export function lineageScore(a: Provenance, b: Provenance): number {
  let score = 0;
  if (a.lineage === b.lineage) score += 2;
  score += tagOverlap(a, b).length;
  if (a.author === b.author) score += 1;
  return score;
}

export function assetLineage(asset: Asset): string {
  return asset.provenance.lineage;
}

export function isConflictingPair(a: Asset, b: Asset): boolean {
  return licenseCompatibility(a.provenance.license, b.provenance.license) === 'conflict';
}

export function sharedLineage(assets: Asset[]): string | null {
  if (assets.length < 2) return null;
  const first = assets[0].provenance.lineage;
  return assets.every((a) => a.provenance.lineage === first) ? first : null;
}
