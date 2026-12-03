# AssetQuest

> AssetQuest is a browser roguelike where every sprite, texture and level you encounter carries inspectable provenance (author, license, source, version, tags), and your inspections drive upgrades, synergies and end-of-run decisions.

Task: AssetQuest: browser roguelike where inspecting sprites, textures and levels as you run drives decisions; better than generic roguelikes by making asset provenance the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic roguelikes that treat assets as decoration: AssetQuest makes provenance the core mechanic
- Astra Survival's fixed upgrade/shop loop: AssetQuest adds an inspect layer that changes what you buy and fight
- Shattered Pixel Dungeon's class/talent depth: AssetQuest adds asset-lineage synergies on top of classes
- Flambeur's deterministic engine: AssetQuest keeps a pure deterministic core but exposes asset metadata as first-class game state

## Features
- Inspect mode (E key): hover/select any sprite, texture or tile to open a provenance card (author, license, source, version, tags, license-compatibility)
- Provenance-driven upgrades: between floors, choose upgrades whose asset lineage matches your current build (e.g., 'licensed-CC0', 'hand-painted', 'procedural')
- Lineage synergies: two items from the same asset family activate a bonus; conflicting licenses (e.g., GPL vs MIT) trigger a risk/reward choice
- Level-as-asset: each floor is a level asset with its own provenance; inspecting it reveals hidden rooms, hazards and a bonus
- Provenance-gated loot: some relics only appear if you inspected the matching asset family
- Run summary: end-of-run report shows asset lineage coverage, license conflicts resolved and provenance score
- Deterministic seeded simulation, fixed-step loop, Canvas pixel-art rendering, synthesized Web Audio, localStorage save
- Accessibility: reduced-motion, keyboard-first controls, high-contrast provenance cards

## Stack
TypeScript + Vite + Vitest, Canvas 2D pixel-art renderer, native Web Audio, no runtime dependencies, runs locally via `npm run dev`

## Becoming a plugin
Core logic (run state, asset registry, provenance rules, combat, upgrades) lives in a dependency-free `src/core` module with no DOM/Canvas imports; the browser UI is a thin shell over it. Wrap as a plugin by importing `src/core` into any host (e.g., a game engine, a web app, or a Sentry-style tool) and driving it with `step(state, input)` and rendering via the host's own canvas or DOM; the core can also be compiled to a single ESM bundle for embedding.

## Steps
- [x] 1. Scaffold project: `npm init -y`, install typescript, vite, vitest; add `npm test` script; commit skeleton
- [x] 2. Create `src/core/types.ts` (RunState, Asset, Provenance, Floor) and `src/core/assets.ts` with a seeded asset registry of ~20 sprites/textures/levels, each with provenance metadata
- [x] 3. Write `src/core/provenance.ts`: license-compatibility and lineage-match rules with unit tests (Vitest)
- [x] 4. Implement `src/core/run.ts`: seeded movement, combat, floor progression, inspect action, and upgrade/shop decisions driven by provenance; add unit tests
- [x] 5. Build `src/ui/renderer.ts`: Canvas pixel-art diorama rendering the run and the inspected asset
- [x] 6. Build `src/ui/inspect.ts`: provenance card overlay (author, license, source, version, tags, lineage) with keyboard navigation
- [x] 7. Build `src/ui/hud.ts` and `src/ui/audio.ts`: HUD, run summary, synthesized Web Audio cues
- [x] 8. Wire `src/main.ts`: fixed-step loop, input handling, save/load via localStorage, title/continue flow
- [x] 9. Add `src/core/index.ts` as the plugin entry point exporting the pure core API; write a smoke test importing only the core
- [x] 10. Add end-of-run provenance report screen and localStorage persistence of best runs
- [x] 11. Run full test suite and a headless smoke check (`npm test`, `npm run build`)
- [x] 12. Write README.md: how to run locally, controls, how to turn the core into a plugin (import `src/core`, drive `step`, render via host), and asset credits
- [x] 13. Add a core path that sets status 'summary' (e.g., after final floor) and wire the report screen to it
- [x] 14. Guarantee availableUpgrades returns 3 options (pad or re-roll) so 1/2/3 hints match the UI
- [x] 15. Implement provenance-gated loot: grant relics only when the matching asset family was inspected
- [ ] 16. Use lineageMatch/lineageScore in the synergy logic and grant the hidden-room bonus on visiting the room, not on inspect
