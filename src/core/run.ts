// AssetQuest core run logic — seeded movement, combat, floors, inspect, upgrades.
import type { Asset, Floor, Input, RunState } from './types';
import { REGISTRY, getAsset, mulberry32 } from './assets';
import { licenseCompatibility, lineageMatch, lineageScore } from './provenance';

export interface UpgradeOption {
  id: string;
  assetId: string;
  label: string;
  lineage: string;
  kind: 'hp' | 'gold' | 'score' | 'relic';
  amount: number;
}

export interface RunContext {
  registry: Asset[];
}

const DEFAULT_REGISTRY = REGISTRY;

export const MAX_FLOORS = 5;

function rng(state: RunState): () => number {
  // derive a deterministic stream from rngState
  return mulberry32(state.rngState >>> 0);
}

function nextRngState(state: RunState, draws: number): number {
  const r = rng(state);
  for (let i = 0; i < draws; i++) r();
  // mulberry32 has internal state; re-seed from final output for determinism
  return Math.floor(r() * 0xffffffff) >>> 0;
}

export function createRun(seed = 1, registry: Asset[] = DEFAULT_REGISTRY): RunState {
  const state: RunState = {
    seed,
    floor: 1,
    hp: 20,
    maxHp: 20,
    gold: 0,
    player: { x: 1, y: 1 },
    inspected: [],
    inventory: [],
    licenseConflicts: 0,
    licenseConflictsResolved: 0,
    provenanceScore: 0,
    status: 'playing',
    rngState: seed >>> 0,
  };
  void registry;
  return state;
}

export function getFloor(state: RunState, registry: Asset[] = DEFAULT_REGISTRY): Floor {
  const levels = registry.filter((a) => a.kind === 'level');
  const asset = levels[(state.floor - 1) % levels.length];
  const r = mulberry32((state.seed ^ (state.floor * 0x9e3779b9)) >>> 0);
  const width = 8 + Math.floor(r() * 4);
  const height = 6 + Math.floor(r() * 3);
  const hazards = [];
  const hazardCount = 2 + Math.floor(r() * 3);
  for (let i = 0; i < hazardCount; i++) {
    hazards.push({ x: 2 + Math.floor(r() * (width - 3)), y: 2 + Math.floor(r() * (height - 3)) });
  }
  const hiddenRoom = { x: width - 2, y: height - 2 };
  return { index: state.floor, assetId: asset.id, name: asset.name, width, height, hazards, hiddenRoom };
}

export function currentFloorAsset(state: RunState, registry: Asset[] = DEFAULT_REGISTRY): Asset | undefined {
  return getAsset(getFloor(state, registry).assetId, registry);
}

function isHazard(floor: Floor, x: number, y: number): boolean {
  return floor.hazards.some((h) => h.x === x && h.y === y);
}

function isExit(floor: Floor, x: number, y: number): boolean {
  return x === floor.width - 1 && y === floor.height - 1;
}

export function availableUpgrades(state: RunState, registry: Asset[] = DEFAULT_REGISTRY): UpgradeOption[] {
  const r = mulberry32((state.seed ^ (state.floor * 0x51f15e) ^ 0xabc) >>> 0);
  const sprites = registry.filter((a) => a.kind === 'sprite');
  const options: UpgradeOption[] = [];
  const used = new Set<string>();
  const inventoryLineages = new Set(
    state.inventory.map((id) => getAsset(id, registry)?.provenance.lineage).filter(Boolean) as string[]
  );
  // prefer lineages matching current build
  const sorted = [...sprites].sort((a, b) => {
    const am = inventoryLineages.has(a.provenance.lineage) ? 1 : 0;
    const bm = inventoryLineages.has(b.provenance.lineage) ? 1 : 0;
    return bm - am;
  });
  let attempts = 0;
  while (options.length < 3 && attempts < 30) {
    attempts++;
    const asset = sorted[Math.floor(r() * Math.min(sorted.length, 6))];
    if (!asset || used.has(asset.id)) continue;
    used.add(asset.id);
    const kinds: UpgradeOption['kind'][] = ['hp', 'gold', 'score'];
    const kind = kinds[Math.floor(r() * kinds.length)];
    const amount = kind === 'hp' ? 4 + Math.floor(r() * 4) : kind === 'gold' ? 5 + Math.floor(r() * 8) : 2 + Math.floor(r() * 4);
    options.push({
      id: `upg-${state.floor}-${options.length}`,
      assetId: asset.id,
      label: `${asset.name}: ${kind === 'hp' ? `+${amount} max HP` : kind === 'gold' ? `+${amount} gold` : `+${amount} provenance`}`,
      lineage: asset.provenance.lineage,
      kind,
      amount,
    });
  }
  // pad with generic fallbacks so the UI always shows 3 options
  const fallbackKinds: UpgradeOption['kind'][] = ['gold', 'score', 'hp'];
  let fi = 0;
  while (options.length < 3) {
    const kind = fallbackKinds[fi % fallbackKinds.length];
    const amount = kind === 'hp' ? 4 : kind === 'gold' ? 6 : 3;
    options.push({
      id: `upg-${state.floor}-pad-${fi}`,
      assetId: '',
      label: `Fallback: ${kind === 'hp' ? `+${amount} max HP` : kind === 'gold' ? `+${amount} gold` : `+${amount} provenance`}`,
      lineage: 'generic',
      kind,
      amount,
    });
    fi++;
  }
  return options.slice(0, 3);
}

function applyUpgrade(state: RunState, opt: UpgradeOption): RunState {
  const next = { ...state };
  if (opt.kind === 'hp') { next.maxHp += opt.amount; next.hp += opt.amount; }
  if (opt.kind === 'gold') next.gold += opt.amount;
  if (opt.kind === 'score') next.provenanceScore += opt.amount;
  return next;
}

function advanceFloor(state: RunState): RunState {
  const next = { ...state, floor: state.floor + 1 };
  next.player = { x: 1, y: 1 };
  next.rngState = nextRngState(next, 3);
  if (state.floor >= MAX_FLOORS) {
    next.status = 'summary';
  } else {
    next.status = 'upgrade';
  }
  return next;
}

export function step(state: RunState, input: Input, registry: Asset[] = DEFAULT_REGISTRY): RunState {
  if (state.status === 'title') {
    if (input.type === 'start') return { ...state, status: 'playing' };
    return state;
  }
  if (state.status === 'summary' || state.status === 'dead') return state;

  if (state.status === 'upgrade') {
    if (input.type === 'choose' && typeof input.choice === 'number') {
      const opts = availableUpgrades(state, registry);
      const opt = opts[input.choice];
      if (!opt) return state;
      let next = applyUpgrade(state, opt);
      // license conflict resolution: if an inventory relic conflicts with the upgrade asset, resolve it
      const upgradeAsset = getAsset(opt.assetId, registry);
      if (upgradeAsset) {
        for (const id of state.inventory) {
          const relic = getAsset(id, registry);
          if (relic && licenseCompatibility(relic.provenance.license, upgradeAsset.provenance.license) === 'conflict') {
            next.licenseConflictsResolved += 1;
          }
        }
      }
      next.status = 'playing';
      return next;
    }
    return state;
  }

  // playing
  const floor = getFloor(state, registry);
  if (input.type === 'inspect') {
    const asset = currentFloorAsset(state, registry);
    if (!asset) return state;
    const already = state.inspected.includes(asset.id);
    const next = { ...state, inspected: already ? state.inspected : [...state.inspected, asset.id] };
    if (!already) {
      next.provenanceScore += 5;
    }
    return next;
  }

  if (input.type === 'move') {
    const dx = input.dx ?? 0;
    const dy = input.dy ?? 0;
    const nx = Math.max(0, Math.min(floor.width - 1, state.player.x + dx));
    const ny = Math.max(0, Math.min(floor.height - 1, state.player.y + dy));
    let next: RunState = { ...state, player: { x: nx, y: ny } };
    // hazard combat
    if (isHazard(floor, nx, ny)) {
      next.hp -= 3;
      next.provenanceScore = Math.max(0, next.provenanceScore - 1);
      if (next.hp <= 0) {
        next.hp = 0;
        next.status = 'dead';
        return next;
      }
    }
    // hidden room pickup
    if (floor.hiddenRoom && nx === floor.hiddenRoom.x && ny === floor.hiddenRoom.y) {
      next.gold += 3;
      next.provenanceScore += 2;
    }
    // exit
    if (isExit(floor, nx, ny)) {
      // collect a relic from the floor asset lineage
      const floorAsset = currentFloorAsset(state, registry);
      if (floorAsset) {
        // provenance-gated loot: relic only if the matching asset family was inspected
        const inspectedLineages = new Set(
          state.inspected.map((id) => getAsset(id, registry)?.provenance.lineage).filter(Boolean) as string[]
        );
        const familyInspected = inspectedLineages.has(floorAsset.provenance.lineage);
        const relics = registry.filter((a) => a.kind === 'sprite' && a.provenance.lineage === floorAsset.provenance.lineage);
        if (familyInspected && relics.length > 0) {
          const relic = relics[0];
          next.inventory = [...next.inventory, relic.id];
          // license conflict check vs existing inventory
          for (const id of next.inventory.slice(0, -1)) {
            const existing = getAsset(id, registry);
            if (existing && licenseCompatibility(existing.provenance.license, relic.provenance.license) === 'conflict') {
              next.licenseConflicts += 1;
            }
          }
          // lineage synergy: score pairs via lineageMatch/lineageScore
          let synergy = 0;
          let matches = 0;
          for (const id of next.inventory) {
            const a = getAsset(id, registry);
            if (!a) continue;
            if (lineageMatch(relic.provenance, a.provenance)) {
              matches++;
              synergy += lineageScore(relic.provenance, a.provenance);
            }
          }
          if (matches >= 2) next.provenanceScore += synergy;
        }
      }
      next = advanceFloor(next);
      return next;
    }
    return next;
  }

  return state;
}

export function runSummary(state: RunState, registry: Asset[] = DEFAULT_REGISTRY) {
  const inspectedAssets = state.inspected.map((id) => getAsset(id, registry)).filter(Boolean) as Asset[];
  const lineages = new Set(inspectedAssets.map((a) => a.provenance.lineage));
  const inventoryAssets = state.inventory.map((id) => getAsset(id, registry)).filter(Boolean) as Asset[];
  const inventoryLineages = new Set(inventoryAssets.map((a) => a.provenance.lineage));
  return {
    floorsCleared: state.floor - 1,
    provenanceScore: state.provenanceScore,
    inspectedCount: state.inspected.length,
    lineageCoverage: lineages.size,
    inventoryLineageCoverage: inventoryLineages.size,
    licenseConflicts: state.licenseConflicts,
    licenseConflictsResolved: state.licenseConflictsResolved,
    gold: state.gold,
    hp: state.hp,
    status: state.status,
  };
}
