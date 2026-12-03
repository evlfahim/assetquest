# AssetQuest

A browser roguelike where every sprite, texture and level you encounter carries inspectable provenance — and your inspections drive upgrades, synergies and end-of-run decisions.

> Generic roguelikes treat assets as decoration. AssetQuest makes provenance the mechanic.

## Screenshots

_No screenshots yet — see `docs/screenshots/`._

## Why it is better than the alternatives

| Alternative | What it does well | What AssetQuest adds |
| --- | --- | --- |
| Generic roguelikes (assets as decoration) | Fast, deep runs | Provenance is first-class game state, not cosmetic |
| Astra Survival (fixed upgrade/shop loop) | Clear upgrade cadence | An inspect layer that changes what you buy and fight |
| Shattered Pixel Dungeon (class/talent depth) | Class and talent trees | Asset-lineage synergies on top of classes |
| Flambeur (deterministic engine) | Deterministic simulation | Asset metadata exposed as inspectable, gameplay-driving state |

## Features

- **Inspect mode (E)** — hover/select any sprite, texture or tile to open a provenance card (author, license, source, version, tags, license-compatibility)
- **Provenance-driven upgrades** — between floors, choose upgrades whose asset lineage matches your current build (e.g. `licensed-CC0`, `hand-painted`, `procedural`)
- **Lineage synergies** — two items from the same asset family activate a bonus; conflicting licenses (e.g. GPL vs MIT) trigger a risk/reward choice
- **Level-as-asset** — each floor is a level asset with its own provenance; inspecting it reveals hidden rooms, hazards and a bonus
- **Provenance-gated loot** — some relics only appear if you inspected the matching asset family
- **Run summary** — end-of-run report shows asset lineage coverage, license conflicts resolved and provenance score
- **Deterministic seeded simulation** — fixed-step loop, Canvas pixel-art rendering, synthesized Web Audio, localStorage save
- **Accessibility** — reduced-motion support, keyboard-first controls, high-contrast provenance cards

## Install and run

```bash
npm install
npm run dev      # start the dev server (Vite)
```

Then open the printed local URL. No runtime dependencies; TypeScript + Vite + Vitest only.

## Tests

```bash
npm test         # Vitest suite (core logic, UI helpers, smoke test)
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Controls

- **Arrow keys / WASD** — move the hero
- **E** — inspect the current asset (opens the provenance card)
- **1 / 2 / 3** — choose an upgrade between floors
- **Enter / Space** — start / confirm
- **C** — continue from a saved run
- **M** — mute / unmute audio
- **H** — toggle high-contrast mode
- **Esc** — close the provenance card

Reduced-motion is respected via `prefers-reduced-motion`.

## How it works

- `src/core/` — pure, dependency-free game logic: seeded asset registry (~20 sprites/textures/levels with provenance metadata), license-compatibility and lineage rules, seeded movement/combat/floor progression, inspect action, provenance-driven upgrades and run summary. No DOM/Canvas imports.
- `src/ui/` — thin browser shell: Canvas pixel-art renderer, provenance card overlay, HUD, run summary/report, synthesized Web Audio cues.
- `src/main.ts` — fixed-step loop, input handling, localStorage save/load, title/continue flow.

## Turning the core into a plugin

The core is a dependency-free ESM module. Import it from any host (game engine, web app, tool) and drive it yourself:

```ts
import { createRun, step, getFloor, runSummary } from './src/core';

let state = createRun(1337);
state = step(state, { type: 'move', dx: 1, dy: 0 });
state = step(state, { type: 'inspect' });
// render via the host's own canvas/DOM from state + getFloor(state)
```

Key exports (see `src/core/index.ts`): `createRun`, `step`, `getFloor`, `currentFloorAsset`, `availableUpgrades`, `runSummary`, `REGISTRY`, `getAsset`, `licenseCompatibility`, `lineageMatch`, `lineageScore`, `isConflictingPair`, `sharedLineage`, `mulberry32`.

The core is deterministic (seeded PRNG), so the same seed always produces the same run — ideal for replays, tests and embedding.

## Asset credits

All assets in the registry are procedurally generated in-repo (`src/core/assets.ts`) with seeded provenance metadata (authors, licenses, sources, versions, tags, lineages). No third-party art is bundled; the metadata is illustrative of the provenance-tracking mechanic.
