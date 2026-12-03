# Changelog

## 0.1.0

Initial release.

- Deterministic seeded core (`src/core`): seeded asset registry (~20 sprites/textures/levels with provenance metadata), license-compatibility and lineage rules, movement/combat/floor progression, inspect action, provenance-driven upgrades, run summary.
- Canvas pixel-art renderer, provenance card overlay, HUD, run summary/report, synthesized Web Audio cues.
- Fixed-step loop, keyboard-first controls, localStorage save/load and best-run persistence, title/continue flow.
- Provenance-gated loot, lineage synergies, hidden-room bonuses, license-conflict risk/reward choices.
- Accessibility: reduced-motion support, high-contrast mode, keyboard-first controls.
- Plugin-ready core: dependency-free ESM entry point (`src/core/index.ts`) for embedding in any host.
