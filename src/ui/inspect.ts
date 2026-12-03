// AssetQuest provenance card overlay — keyboard-navigable inspect UI.
// Pure logic (card model + navigation) is DOM-free and unit-testable;
// the DOM renderer is a thin shell.
import type { Asset } from '../core/types';
import { licenseCompatibility } from '../core/provenance';

export interface CardModel {
  id: string;
  name: string;
  kind: string;
  lineage: string;
  license: string;
  author: string;
  source: string;
  version: string;
  tags: string[];
  licenseNote: string;
}

export function buildCardModel(asset: Asset): CardModel {
  const p = asset.provenance;
  // self-compatibility note: CC-BY-SA vs CC-BY etc. — show license posture
  const note = licenseCompatibility(p.license, p.license) === 'compatible'
    ? 'Self-compatible'
    : 'Review license before reuse';
  return {
    id: asset.id,
    name: asset.name,
    kind: asset.kind,
    lineage: p.lineage,
    license: p.license,
    author: p.author,
    source: p.source,
    version: p.version,
    tags: [...p.tags],
    licenseNote: note,
  };
}

export interface InspectNav {
  open: boolean;
  index: number;
}

export function createNav(): InspectNav {
  return { open: false, index: 0 };
}

export function nextIndex(index: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return ((index + delta) % length + length) % length;
}

export type NavAction = 'toggle' | 'close' | 'open' | 'move' | 'none';

export function handleKey(nav: InspectNav, key: string, length: number): { nav: InspectNav; action: NavAction } {
  if (key === 'Escape') return { nav: { ...nav, open: false }, action: 'close' };
  if (key === 'e' || key === 'E' || key === 'Enter' || key === ' ') {
    if (!nav.open) return { nav: { open: true, index: 0 }, action: 'open' };
    return { nav, action: 'none' };
  }
  if (!nav.open) return { nav, action: 'none' };
  if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'j' || key === 'l') {
    return { nav: { ...nav, index: nextIndex(nav.index, 1, length) }, action: 'move' };
  }
  if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'k' || key === 'h') {
    return { nav: { ...nav, index: nextIndex(nav.index, -1, length) }, action: 'move' };
  }
  if (key === 'Home') return { nav: { ...nav, index: 0 }, action: 'move' };
  if (key === 'End') return { nav: { ...nav, index: length - 1 }, action: 'move' };
  return { nav, action: 'none' };
}

// ---- DOM shell ----

export interface CardOptions {
  highContrast?: boolean;
  reducedMotion?: boolean;
}

export function renderCard(container: HTMLElement, asset: Asset, opts: CardOptions = {}): void {
  const model = buildCardModel(asset);
  container.innerHTML = '';
  container.className = 'assetquest-card' + (opts.highContrast ? ' aq-high-contrast' : '');
  container.setAttribute('role', 'dialog');
  container.setAttribute('aria-label', `Provenance card: ${model.name}`);

  const title = document.createElement('h2');
  title.textContent = model.name;
  container.appendChild(title);

  const meta = document.createElement('dl');
  const rows: [string, string][] = [
    ['Kind', model.kind],
    ['Lineage', model.lineage],
    ['License', model.license],
    ['Author', model.author],
    ['Source', model.source],
    ['Version', model.version],
  ];
  for (const [k, v] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    meta.appendChild(dt);
    meta.appendChild(dd);
  }
  container.appendChild(meta);

  const tags = document.createElement('div');
  tags.className = 'aq-tags';
  for (const t of model.tags) {
    const chip = document.createElement('span');
    chip.className = 'aq-tag';
    chip.textContent = t;
    tags.appendChild(chip);
  }
  container.appendChild(tags);

  const note = document.createElement('p');
  note.className = 'aq-license-note';
  note.textContent = model.licenseNote;
  container.appendChild(note);
}

export function renderNav(container: HTMLElement, nav: InspectNav, count: number): void {
  container.textContent = nav.open ? `${nav.index + 1} / ${count}` : '';
}
