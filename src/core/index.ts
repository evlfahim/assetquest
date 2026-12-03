// AssetQuest core — plugin entry point.
// Pure, dependency-free, no DOM/Canvas imports. Hosts drive it via step(state, input).

export type { License, AssetKind, Provenance, Asset, Floor, RunState, Input } from './types';

export { mulberry32, buildRegistry, REGISTRY, getAsset, assetsByKind, assetsByLineage } from './assets';

export {
  licenseCompatibility,
  licensesCompatible,
  lineageMatch,
  tagOverlap,
  lineageScore,
  assetLineage,
  isConflictingPair,
  sharedLineage,
} from './provenance';
export type { LicenseCompatibility } from './provenance';

export {
  createRun,
  getFloor,
  currentFloorAsset,
  availableUpgrades,
  step,
  runSummary,
  MAX_FLOORS,
} from './run';
export type { UpgradeOption, RunContext } from './run';
