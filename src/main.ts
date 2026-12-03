// AssetQuest entry point — fixed-step loop, input, save/load, title/continue flow.
import type { Input, RunState } from './core/types';
import { createRun, step, availableUpgrades, currentFloorAsset } from './core/run';
import { getAsset } from './core/assets';
import { render } from './ui/renderer';
import { buildHudModel, renderHud, buildSummaryModel, inventoryNames } from './ui/hud';
import { createNav, handleKey, renderCard, renderNav } from './ui/inspect';
import { AudioEngine } from './ui/audio';

const SAVE_KEY = 'assetquest.save.v1';
const BEST_KEY = 'assetquest.best.v1';
const FIXED_STEP = 1000 / 60;

interface SaveData {
  state: RunState;
  savedAt: number;
}

function loadSave(): RunState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data || !data.state) return null;
    return data.state;
  } catch {
    return null;
  }
}

function saveGame(state: RunState): void {
  try {
    const data: SaveData = { state, savedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* storage unavailable */ }
}

function clearSave(): void {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

function loadBest(): { score: number; floor: number } | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function saveBest(state: RunState): void {
  try {
    const prev = loadBest();
    const cur = { score: state.provenanceScore, floor: state.floor };
    if (!prev || cur.score > prev.score) localStorage.setItem(BEST_KEY, JSON.stringify(cur));
  } catch { /* ignore */ }
}

function isReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function boot(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement | null;
  const hudEl = document.getElementById('hud');
  const cardEl = document.getElementById('card');
  const navEl = document.getElementById('nav');
  const overlayEl = document.getElementById('overlay');
  if (!canvas || !hudEl || !cardEl || !navEl || !overlayEl) return;
  const maybeCtx = canvas.getContext('2d');
  if (!maybeCtx) return;
  const ctx: CanvasRenderingContext2D = maybeCtx;
  const hud = hudEl;
  const card = cardEl;
  const navEl2 = navEl;
  const overlay = overlayEl;

  let state: RunState = { ...createRun(Date.now() & 0xffffffff), status: 'title' };
  const saved = loadSave();
  let hasSave = !!saved && saved.status !== 'summary' && saved.status !== 'dead';

  let highContrast = false;
  let muted = false;
  let nav = createNav();
  let lastInspectedId: string | null = null;
  let lastTime = 0;
  let acc = 0;
  let raf = 0;

  const audio = new AudioEngine(typeof AudioContext !== 'undefined' ? new AudioContext() : null);

  function cue(name: 'move' | 'inspect' | 'hit' | 'pickup' | 'exit' | 'upgrade' | 'conflict' | 'death' | 'start') {
    audio.play(name);
  }

  function overlayContent(): void {
    overlay.innerHTML = '';
    if (state.status === 'title') {
      const h = document.createElement('h2'); h.textContent = 'ASSETQUEST';
      const p = document.createElement('p'); p.textContent = 'Every sprite carries provenance. Inspect it. Spend it.';
      const best = loadBest();
      const b = document.createElement('p');
      b.textContent = best ? `Best run: ${best.score} score · floor ${best.floor}` : 'No runs yet.';
      const hint = document.createElement('p');
      hint.textContent = hasSave ? 'Enter: new run · C: continue saved run' : 'Enter: start run';
      overlay.append(h, p, b, hint);
      overlay.style.display = 'flex';
      return;
    }
    if (state.status === 'upgrade') {
      const h = document.createElement('h2'); h.textContent = 'CHOOSE AN UPGRADE';
      const opts = availableUpgrades(state);
      const list = document.createElement('div');
      list.className = 'aq-summary-list';
      opts.forEach((o, i) => {
        const li = document.createElement('div');
        li.textContent = `[${i + 1}] ${o.label}  (${o.lineage})`;
        li.style.cursor = 'pointer';
        li.addEventListener('click', () => chooseUpgrade(i));
        list.appendChild(li);
      });
      const p = document.createElement('p'); p.textContent = 'Press 1/2/3 or click';
      overlay.append(h, list, p);
      overlay.style.display = 'flex';
      return;
    }
    if (state.status === 'summary' || state.status === 'dead') {
      const h = document.createElement('h2'); h.textContent = state.status === 'dead' ? 'RUN ENDED' : 'RUN COMPLETE';
      const model = buildSummaryModel(state);
      const list = document.createElement('ul');
      list.className = 'aq-summary-list';
      for (const line of model.lines) {
        const li = document.createElement('li'); li.textContent = line; list.appendChild(li);
      }
      const inv = inventoryNames(state);
      const invP = document.createElement('p');
      invP.textContent = inv.length ? `Relics: ${inv.join(', ')}` : 'No relics collected.';
      const hint = document.createElement('p'); hint.textContent = 'Enter: new run';
      overlay.append(h, list, invP, hint);
      overlay.style.display = 'flex';
      return;
    }
    overlay.style.display = 'none';
  }

  function chooseUpgrade(i: number): void {
    const prev = state;
    state = step(state, { type: 'choose', choice: i });
    if (state !== prev) {
      cue('upgrade');
      if (state.licenseConflictsResolved > prev.licenseConflictsResolved) cue('conflict');
      saveGame(state);
      refresh();
    }
  }

  function refresh(): void {
    render(ctx, state, {
      reducedMotion: isReducedMotion(),
      highContrast,
      inspectedAssetId: lastInspectedId,
      time: performance.now(),
    });
    renderHud(hud, buildHudModel(state), { highContrast });
    overlayContent();
    // card
    const asset = lastInspectedId ? getAsset(lastInspectedId) : currentFloorAsset(state);
    if (nav.open && asset) {
      renderCard(card, asset, { highContrast, reducedMotion: isReducedMotion() });
      card.classList.add('open');
      renderNav(navEl2, nav, 1);
    } else {
      card.classList.remove('open');
      renderNav(navEl2, nav, 1);
    }
  }

  function handleInput(input: Input): void {
    if (state.status === 'title') {
      if (input.type === 'start') {
        state = step(state, { type: 'start' });
        cue('start');
        saveGame(state);
      } else if (input.type === 'confirm' && hasSave && saved) {
        state = saved;
        hasSave = false;
        cue('start');
        saveGame(state);
      }
      refresh();
      return;
    }
    if (state.status === 'summary' || state.status === 'dead') {
      if (input.type === 'start' || input.type === 'confirm') {
        saveBest(state);
        clearSave();
        state = { ...createRun(Date.now() & 0xffffffff), status: 'playing' };
        lastInspectedId = null;
        nav = createNav();
        cue('start');
        saveGame(state);
        refresh();
      }
      return;
    }
    if (state.status === 'upgrade') {
      if (input.type === 'choose' && typeof input.choice === 'number') chooseUpgrade(input.choice);
      return;
    }
    // playing
    if (input.type === 'inspect') {
      const floorAsset = currentFloorAsset(state);
      state = step(state, { type: 'inspect' });
      if (floorAsset) {
        lastInspectedId = floorAsset.id;
        nav = { open: true, index: 0 };
      }
      cue('inspect');
      saveGame(state);
      refresh();
      return;
    }
    if (input.type === 'move') {
      const prevHp = state.hp;
      const prevGold = state.gold;
      const prevStatus = state.status;
      state = step(state, input);
      if (state.hp < prevHp) cue('hit');
      else if (state.gold > prevGold) cue('pickup');
      if (state.status === 'upgrade' && prevStatus === 'playing') cue('exit');
      if (state.status === 'dead' && prevStatus === 'playing') { cue('death'); saveBest(state); }
      saveGame(state);
      refresh();
      return;
    }
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'm' || k === 'M') { muted = !muted; audio.setMuted(muted); return; }
    if (k === 'h' || k === 'H') { highContrast = !highContrast; refresh(); return; }
    if (nav.open) {
      const res = handleKey(nav, k, 1);
      nav = res.nav;
      if (res.action === 'close') { refresh(); return; }
      if (res.action === 'open') { refresh(); return; }
      if (res.action === 'move') { refresh(); return; }
      // if card open and key is movement, still allow game move? keep card modal: swallow
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','e','E'].includes(k)) { e.preventDefault(); return; }
    }
    if (state.status === 'title') {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); handleInput({ type: 'start' }); }
      else if (k === 'c' || k === 'C') { e.preventDefault(); handleInput({ type: 'confirm' }); }
      return;
    }
    if (state.status === 'summary' || state.status === 'dead') {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); handleInput({ type: 'start' }); }
      return;
    }
    if (state.status === 'upgrade') {
      if (k === '1' || k === '2' || k === '3') { e.preventDefault(); handleInput({ type: 'choose', choice: Number(k) - 1 }); }
      return;
    }
    // playing
    if (k === 'e' || k === 'E') { e.preventDefault(); handleInput({ type: 'inspect' }); return; }
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); handleInput({ type: 'move', dx: 0, dy: -1 }); return; }
    if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); handleInput({ type: 'move', dx: 0, dy: 1 }); return; }
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); handleInput({ type: 'move', dx: -1, dy: 0 }); return; }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); handleInput({ type: 'move', dx: 1, dy: 0 }); return; }
  });

  function loop(t: number): void {
    if (!lastTime) lastTime = t;
    const dt = t - lastTime;
    lastTime = t;
    acc += dt;
    while (acc >= FIXED_STEP) {
      acc -= FIXED_STEP;
      // fixed-step: rendering is time-based; game logic is input-driven (discrete)
    }
    render(ctx, state, {
      reducedMotion: isReducedMotion(),
      highContrast,
      inspectedAssetId: lastInspectedId,
      time: t,
    });
    raf = requestAnimationFrame(loop);
  }

  refresh();
  raf = requestAnimationFrame(loop);

  // expose for debugging
  (window as unknown as { __assetquest?: unknown }).__assetquest = { getState: () => state, audio };
  void raf;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') boot();
