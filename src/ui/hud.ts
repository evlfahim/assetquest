// AssetQuest HUD — pure model + thin DOM shell.
import type { RunState } from '../core/types';
import { runSummary } from '../core/run';
import type { Asset } from '../core/types';
import { getAsset } from '../core/assets';

export interface HudModel {
  floor: number;
  hp: number;
  maxHp: number;
  gold: number;
  provenanceScore: number;
  inspectedCount: number;
  inventoryCount: number;
  licenseConflicts: number;
  licenseConflictsResolved: number;
  status: RunState['status'];
}

export function buildHudModel(state: RunState): HudModel {
  return {
    floor: state.floor,
    hp: state.hp,
    maxHp: state.maxHp,
    gold: state.gold,
    provenanceScore: state.provenanceScore,
    inspectedCount: state.inspected.length,
    inventoryCount: state.inventory.length,
    licenseConflicts: state.licenseConflicts,
    licenseConflictsResolved: state.licenseConflictsResolved,
    status: state.status,
  };
}

export interface SummaryModel {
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
  lines: string[];
}

export function buildSummaryModel(state: RunState, registry?: Asset[]): SummaryModel {
  const s = runSummary(state, registry);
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
  return { ...s, lines };
}

export function renderHud(container: HTMLElement, model: HudModel, opts: { highContrast?: boolean } = {}): void {
  container.innerHTML = '';
  container.className = 'assetquest-hud' + (opts.highContrast ? ' aq-high-contrast' : '');
  container.setAttribute('role', 'status');
  container.setAttribute('aria-label', 'Run status');
  const items: [string, string][] = [
    ['Floor', String(model.floor)],
    ['HP', `${model.hp}/${model.maxHp}`],
    ['Gold', String(model.gold)],
    ['Score', String(model.provenanceScore)],
    ['Inspected', String(model.inspectedCount)],
    ['Relics', String(model.inventoryCount)],
    ['Conflicts', `${model.licenseConflicts}/${model.licenseConflictsResolved}`],
  ];
  for (const [k, v] of items) {
    const cell = document.createElement('div');
    cell.className = 'aq-hud-cell';
    const label = document.createElement('span');
    label.className = 'aq-hud-label';
    label.textContent = k;
    const value = document.createElement('span');
    value.className = 'aq-hud-value';
    value.textContent = v;
    cell.appendChild(label);
    cell.appendChild(value);
    container.appendChild(cell);
  }
}

export function renderSummary(container: HTMLElement, model: SummaryModel, opts: { highContrast?: boolean } = {}): void {
  container.innerHTML = '';
  container.className = 'assetquest-summary' + (opts.highContrast ? ' aq-high-contrast' : '');
  container.setAttribute('role', 'dialog');
  container.setAttribute('aria-label', 'Run summary');
  const title = document.createElement('h2');
  title.textContent = 'Run Summary';
  container.appendChild(title);
  const list = document.createElement('ul');
  for (const line of model.lines) {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  }
  container.appendChild(list);
}

export function inventoryNames(state: RunState, registry?: Asset[]): string[] {
  return state.inventory.map((id) => getAsset(id, registry)?.name ?? id);
}
