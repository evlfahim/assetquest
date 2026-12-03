// AssetQuest Canvas pixel-art diorama renderer — thin UI shell over core.
import type { Asset, Floor, RunState } from '../core/types';
import { getFloor, currentFloorAsset } from '../core/run';
import { getAsset } from '../core/assets';

export interface RenderOptions {
  tileSize?: number;
  inspectedAssetId?: string | null;
  reducedMotion?: boolean;
  time?: number; // ms timestamp for subtle animation
  highContrast?: boolean;
}

const TILE = 32;

function hsl(h: number, s: number, l: number): string {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function drawPixelSprite(ctx: CanvasRenderingContext2D, asset: Asset, x: number, y: number, size: number) {
  // deterministic 8x8 pixel pattern from asset hue/pattern
  const px = size / 8;
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 8; i++) {
      const v = Math.sin((i * 12.9898 + j * 78.233 + asset.pattern * 37.7) * 0.7) * 43758.5453;
      const on = (v - Math.floor(v)) > 0.45;
      if (!on) continue;
      const l = 35 + ((i + j) % 3) * 12;
      ctx.fillStyle = hsl(asset.hue + (i * 4) % 40 - 20, 60, l);
      ctx.fillRect(x + i * px, y + j * px, px - 0.5, px - 0.5);
    }
  }
}

function drawFloorTile(ctx: CanvasRenderingContext2D, _floor: Floor, asset: Asset | undefined, x: number, y: number, size: number, highContrast: boolean) {
  const hue = asset ? asset.hue : 220;
  const base = highContrast ? 18 : 12;
  ctx.fillStyle = hsl(hue, highContrast ? 30 : 22, base + ((x * 7 + y * 13) % 3) * 3);
  ctx.fillRect(x * size, y * size, size, size);
  // subtle grid
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x * size + 0.5, y * size + 0.5, size - 1, size - 1);
}

export function render(
  ctx: CanvasRenderingContext2D,
  state: RunState,
  opts: RenderOptions = {}
): void {
  const tile = opts.tileSize ?? TILE;
  const highContrast = opts.highContrast ?? false;
  const floor = getFloor(state);
  const floorAsset = currentFloorAsset(state);
  const w = floor.width * tile;
  const h = floor.height * tile;

  // background
  ctx.fillStyle = highContrast ? '#000000' : '#0d0a1a';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // floor diorama
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      drawFloorTile(ctx, floor, floorAsset, x, y, tile, highContrast);
    }
  }

  // hidden room
  if (floor.hiddenRoom) {
    const { x, y } = floor.hiddenRoom;
    ctx.fillStyle = highContrast ? '#ffd700' : '#b8860b';
    ctx.fillRect(x * tile + 4, y * tile + 4, tile - 8, tile - 8);
    ctx.fillStyle = '#000';
    ctx.font = `${Math.floor(tile * 0.5)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x * tile + tile / 2, y * tile + tile / 2);
  }

  // exit
  const ex = (floor.width - 1) * tile;
  const ey = (floor.height - 1) * tile;
  ctx.fillStyle = highContrast ? '#00ff88' : '#1f8a4c';
  ctx.fillRect(ex + 3, ey + 3, tile - 6, tile - 6);
  ctx.fillStyle = '#000';
  ctx.font = `${Math.floor(tile * 0.45)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', ex + tile / 2, ey + tile / 2);

  // hazards
  for (const hz of floor.hazards) {
    const hx = hz.x * tile;
    const hy = hz.y * tile;
    ctx.fillStyle = highContrast ? '#ff4444' : '#a83232';
    ctx.beginPath();
    ctx.moveTo(hx + tile / 2, hy + 5);
    ctx.lineTo(hx + tile - 5, hy + tile - 5);
    ctx.lineTo(hx + 5, hy + tile - 5);
    ctx.closePath();
    ctx.fill();
  }

  // player
  const px = state.player.x * tile;
  const py = state.player.y * tile;
  const bob = opts.reducedMotion ? 0 : Math.sin((opts.time ?? 0) / 300) * 2;
  ctx.fillStyle = highContrast ? '#ffffff' : '#f5e6c8';
  ctx.fillRect(px + 6, py + 6 + bob, tile - 12, tile - 12);
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(px + 11, py + 12 + bob, 4, 4);
  ctx.fillRect(px + tile - 15, py + 12 + bob, 4, 4);

  // inspected asset panel (right side)
  const panelX = w + 16;
  const panelW = Math.max(120, ctx.canvas.width - panelX - 8);
  const panelH = Math.min(h, 220);
  ctx.fillStyle = highContrast ? '#111111' : '#171226';
  ctx.fillRect(panelX, 0, panelW, panelH);
  ctx.strokeStyle = highContrast ? '#ffffff' : '#3a2f5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX + 1, 1, panelW - 2, panelH - 2);

  const inspectedId = opts.inspectedAssetId ?? (state.inspected.length ? state.inspected[state.inspected.length - 1] : null);
  const inspected = inspectedId ? getAsset(inspectedId) : undefined;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = highContrast ? '#ffffff' : '#c9b8ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('INSPECT', panelX + 10, 20);

  if (inspected) {
    drawPixelSprite(ctx, inspected, panelX + 10, 30, 72);
    ctx.fillStyle = highContrast ? '#ffffff' : '#e8e0ff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(inspected.name, panelX + 10, 116);
    ctx.font = '10px monospace';
    ctx.fillStyle = highContrast ? '#ffffff' : '#9d8fc4';
    ctx.fillText(`${inspected.kind} · ${inspected.provenance.lineage}`, panelX + 10, 132);
    ctx.fillText(`${inspected.provenance.license}`, panelX + 10, 146);
    ctx.fillText(`by ${inspected.provenance.author}`, panelX + 10, 160);
    ctx.fillText(`${inspected.provenance.source}`, panelX + 10, 174);
    ctx.fillText(`v${inspected.provenance.version}`, panelX + 10, 188);
  } else {
    ctx.fillStyle = highContrast ? '#ffffff' : '#6f6390';
    ctx.font = '10px monospace';
    ctx.fillText('No asset inspected yet.', panelX + 10, 60);
    ctx.fillText('Press E to inspect.', panelX + 10, 76);
  }

  // floor label
  ctx.fillStyle = highContrast ? '#ffffff' : '#8f83b8';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`Floor ${state.floor} — ${floor.name}`, 4, ctx.canvas.height - 6);
}
