// AssetQuest end-of-run provenance report — pure model + thin DOM shell.
import type { RunState } from '../core/types';
import { runSummary } from '../core/run';
import type { Asset } from '../core/types';
import { getAsset } from '../core/assets';

export interface BestRun {
  score: number;
  floor: number;
  inspectedCount: number;
  lineageCoverage: number;
  date: number;
}

export interface ReportModel {
  title: string;
  floorsCleared: number;
  provenanceScore: number;
  inspectedCount: number;
  lineageCoverage: number;
  inventoryLineageCoverage: number;
  licenseConflicts: number;
  licenseConflictsResolved: number;
  gold: number;
  hp: number;
  status: string;
  relics: string[];
  inspectedLineages: string[];
  tags: string[];
  isNewBest: boolean;
  bestRuns: BestRun[];
  lines: string[];
}

export function buildReportModel(
  state: RunState,
  bestRuns: BestRun[],
  registry?: Asset[],
): ReportModel {
  const s = runSummary(state, registry);
  const inspectedAssets = state.inspected.map((id) => getAsset(id, registry)).filter(Boolean) as Asset[];
  const lineages = [...new Set(inspectedAssets.map((a) => a.provenance.lineage))];
  const tags = [...new Set(inspectedAssets.flatMap((a) => a.provenance.tags))];
  const relics = state.inventory.map((id) => getAsset(id, registry)?.name ?? id);
  const isNewBest = bestRuns.length > 0 && bestRuns[0].score === state.provenanceScore && bestRuns[0].floor === state.floor;
  const lines = [
    `Floors cleared: ${s.floorsCleared}`,
    `Provenance score: ${s.provenanceScore}`,
    `Assets inspected: ${s.inspectedCount}`,
    `Lineage coverage: ${s.lineageCoverage}`,
    `Inventory lineage coverage: ${s.inventoryLineageCoverage}`,
    `License conflicts: ${s.licenseConflicts} (resolved: ${s.licenseConflictsResolved})`,
    `Gold: ${s.gold}`,
    `HP remaining: ${s.hp}`,
  ];
  return {
    title: state.status === 'dead' ? 'RUN ENDED' : 'RUN COMPLETE',
    floorsCleared: s.floorsCleared,
    provenanceScore: s.provenanceScore,
    inspectedCount: s.inspectedCount,
    lineageCoverage: s.lineageCoverage,
    inventoryLineageCoverage: s.inventoryLineageCoverage,
    licenseConflicts: s.licenseConflicts,
    licenseConflictsResolved: s.licenseConflictsResolved,
    gold: s.gold,
    hp: s.hp,
    status: s.status,
    relics,
    inspectedLineages: lineages,
    tags,
    isNewBest,
    bestRuns,
    lines,
  };
}

export function renderReport(container: HTMLElement, model: ReportModel, opts: { highContrast?: boolean } = {}): void {
  container.innerHTML = '';
  container.className = 'assetquest-report' + (opts.highContrast ? ' aq-high-contrast' : '');
  container.setAttribute('role', 'dialog');
  container.setAttribute('aria-label', 'End-of-run provenance report');
  const h = document.createElement('h2');
  h.textContent = model.title;
  container.appendChild(h);
  if (model.isNewBest) {
    const nb = document.createElement('p');
    nb.className = 'aq-new-best';
    nb.textContent = '★ NEW BEST RUN ★';
    container.appendChild(nb);
  }
  const list = document.createElement('ul');
  list.className = 'aq-summary-list';
  for (const line of model.lines) {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  }
  container.appendChild(list);
  const relicsP = document.createElement('p');
  relicsP.textContent = model.relics.length ? `Relics: ${model.relics.join(', ')}` : 'No relics collected.';
  container.appendChild(relicsP);
  if (model.inspectedLineages.length) {
    const p = document.createElement('p');
    p.textContent = `Lineages: ${model.inspectedLineages.join(', ')}`;
    container.appendChild(p);
  }
  if (model.tags.length) {
    const p = document.createElement('p');
    p.textContent = `Tags: ${model.tags.join(', ')}`;
    container.appendChild(p);
  }
  if (model.bestRuns.length) {
    const best = document.createElement('div');
    best.className = 'aq-best-runs';
    const bh = document.createElement('h3');
    bh.textContent = 'Best runs';
    best.appendChild(bh);
    const bl = document.createElement('ol');
    model.bestRuns.forEach((b, i) => {
      const li = document.createElement('li');
      li.textContent = `#${i + 1} score ${b.score} · floor ${b.floor} · ${b.inspectedCount} inspected`;
      bl.appendChild(li);
    });
    best.appendChild(bl);
    container.appendChild(best);
  }
}

// Storage helpers — injectable storage for tests.
export function loadBestRuns(storage: Pick<Storage, 'getItem'>): BestRun[] {
  try {
    const raw = storage.getItem('assetquest.best.v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as BestRun[];
    if (parsed && typeof parsed.score === 'number') return [parsed as BestRun];
    return [];
  } catch { return []; }
}

export function recordBestRun(storage: Pick<Storage, 'getItem' | 'setItem'>, run: Omit<BestRun, 'date'>, max = 5): BestRun[] {
  const entry: BestRun = { ...run, date: Date.now() };
  const prev = loadBestRuns(storage);
  const next = [...prev, entry].sort((a, b) => b.score - a.score).slice(0, max);
  try { storage.setItem('assetquest.best.v1', JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
