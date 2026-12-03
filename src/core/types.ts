// AssetQuest core types — no DOM/Canvas imports.

export type License = 'CC0' | 'MIT' | 'Apache-2.0' | 'GPL-3.0' | 'CC-BY-4.0' | 'CC-BY-SA-4.0';

export type AssetKind = 'sprite' | 'texture' | 'level';

export interface Provenance {
  author: string;
  license: License;
  source: string;
  version: string;
  tags: string[];
  lineage: string; // asset family, e.g. 'hand-painted', 'procedural', 'pixel-art'
}

export interface Asset {
  id: string;
  name: string;
  kind: AssetKind;
  provenance: Provenance;
  // simple deterministic visual seed for rendering
  hue: number;
  pattern: number;
}

export interface Floor {
  index: number;
  assetId: string;
  name: string;
  width: number;
  height: number;
  hazards: { x: number; y: number }[];
  hiddenRoom: { x: number; y: number } | null;
}

export interface RunState {
  seed: number;
  floor: number;
  hp: number;
  maxHp: number;
  gold: number;
  player: { x: number; y: number };
  inspected: string[]; // asset ids inspected this run
  inventory: string[]; // asset ids of collected relics
  licenseConflicts: number;
  licenseConflictsResolved: number;
  provenanceScore: number;
  status: 'title' | 'playing' | 'upgrade' | 'summary' | 'dead';
  rngState: number;
}

export interface Input {
  type: 'move' | 'inspect' | 'choose' | 'confirm' | 'cancel' | 'start';
  dx?: number;
  dy?: number;
  choice?: number;
}
