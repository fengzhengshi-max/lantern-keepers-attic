// The painted look: one pre-rendered backdrop (wall, floor, window and sea,
// workbench, door) built once from the seeded random stream, then each frame
// adds the living parts — rain, the lantern's flame and beam, Mira, the
// hotspots, the dialogue box and the inventory strip. All colours are picked
// for a dusk attic: deep teal walls, warm amber light, a grey-green storm sea.

import { FIELD, ITEMS, hotspots } from './world.js';
import { makeRng } from './rng.js';

const W = FIELD.width;
const H = FIELD.height;

const PALETTE = {
  wallTop: '#24384a',
  wallBottom: '#16222e',
  floor: '#4a3423',
  floorDark: '#3a2818',
  wood: '#6b4a2a',
  woodDark: '#54371d',
  brass: '#d9a441',
  brassDark: '#9c7326',
  seaDeep: '#274b5c',
  seaLight: '#4d7d8c',
  skyStorm: '#5a6d7d',
  skyDark: '#3c4c5a',
  parchment: '#f2e3c2',
  ink: '#2c2118',
  miraDress: '#7a2e2e',
  miraShawl: '#2e6b6b',
  miraHair: '#4a2c1c',
  miraSkin: '#f0c9a0',
  glow: '#ffd97a',
};

// ---- small drawing helpers ------------------------------------------------

function wobbly(ctx, points, close) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    ctx.quadraticCurveTo((px + x) / 2 + 3, (py + y) / 2 - 3, x, y);
  }
  if (close) ctx.closePath();
}

function blotch(ctx, rng, x, y, rx, ry, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rng.range(-0.4, 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function grain(ctx, rng, count, area) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = rng.range(area.x, area.x + area.w);
    const y = rng.range(area.y, area.y + area.h);
    ctx.globalAlpha = rng.range(0.03, 0.09);
    ctx.fillStyle = rng.chance(0.5) ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, rng.range(1, 2.4), rng.range(1, 2.4));
  }
  ctx.restore();
}

// ---- the static backdrop ---------------------------------------------------

function paintBackdrop(rng) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Wall: dusk teal, darker toward the floor, with watercolour blotches.
  const wall = ctx.createLinearGradient(0, 0, 0, FIELD.floorY);
  wall.addColorStop(0, PALETTE.wallTop);
  wall.addColorStop(1, PALETTE.wallBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, FIELD.floorY);
  for (let i = 0; i < 26; i += 1) {
    blotch(ctx, rng, rng.range(0, W), rng.range(0, FIELD.floorY), rng.range(60, 220), rng.range(40, 130),
      rng.pick(['#2e4a5e', '#1a2c3a', '#3a5a6b', '#24343f']), rng.range(0.05, 0.13));
  }
  // Warm lamplight wash on the right wall, cool storm wash on the left.
  blotch(ctx, rng, 1010, 300, 320, 260, '#d9a441', 0.10);
  blotch(ctx, rng, 255, 255, 300, 240, '#7fa3b5', 0.10);

  // Timber beams across the top, slightly crooked.
  ctx.fillStyle = PALETTE.woodDark;
  wobbly(ctx, [[0, 28], [1280, 18], [1280, 52], [0, 62]], true);
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  wobbly(ctx, [[0, 30], [1280, 20], [1280, 34], [0, 44]], true);
  ctx.fill();

  // The storm window: an arched opening on the left, sea beyond it.
  paintWindow(ctx, rng);

  // Wooden floor with plank seams and a worn rug.
  const floor = ctx.createLinearGradient(0, FIELD.floorY, 0, H);
  floor.addColorStop(0, PALETTE.floor);
  floor.addColorStop(1, PALETTE.floorDark);
  ctx.fillStyle = floor;
  ctx.fillRect(0, FIELD.floorY, W, H - FIELD.floorY);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x + rng.range(-4, 4), FIELD.floorY);
    ctx.lineTo(x + rng.range(-4, 4), H);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,160,0.06)';
  for (let i = 0; i < 12; i += 1) {
    const y = FIELD.floorY + rng.range(8, 108);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y + rng.range(-3, 3));
    ctx.stroke();
  }
  // Round braided rug in the middle of the floor.
  ctx.save();
  ctx.translate(640, 556);
  for (let r = 150; r > 0; r -= 14) {
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = ['#7a2e2e', '#31435c', '#a07a3e', '#5c3a52'][Math.floor(r / 14) % 4];
    ctx.globalAlpha = 0.55;
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Workbench on the left with jars and tools.
  ctx.fillStyle = PALETTE.wood;
  wobbly(ctx, [[60, 500], [330, 496], [330, 516], [60, 520]], true);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(78, 516, 16, 40);
  ctx.fillRect(296, 516, 16, 40);
  paintJar(ctx, 110, 480, '#7d9b6a');
  paintJar(ctx, 150, 474, '#9b7d5a');
  paintJar(ctx, 285, 478, '#5a7d8c');

  // Door on the right wall, with a brass hook for the key.
  ctx.fillStyle = '#3a2a1a';
  wobbly(ctx, [[1108, 150], [1240, 150], [1240, 520], [1108, 520]], true);
  ctx.fill();
  ctx.strokeStyle = '#241a10';
  ctx.lineWidth = 3;
  ctx.strokeRect(1122, 168, 104, 334);
  ctx.beginPath();
  ctx.moveTo(1174, 168);
  ctx.lineTo(1174, 502);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(1214, 380, 7, 0, Math.PI * 2);
  ctx.fill();

  // A shelf with books above the chest, and a coiled rope.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(690, 400, 230, 12);
  const bookColors = ['#7a2e2e', '#2e6b6b', '#a07a3e', '#31435c', '#5c3a52'];
  let bx = 700;
  for (let i = 0; i < 5; i += 1) {
    const bw = rng.range(20, 30);
    const bh = rng.range(44, 62);
    ctx.fillStyle = bookColors[i % bookColors.length];
    ctx.fillRect(bx, 400 - bh, bw, bh);
    bx += bw + 3;
  }
  ctx.strokeStyle = '#c9b184';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(880, 422, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Dust and grain over everything, for the painted feel.
  grain(ctx, rng, 900, { x: 0, y: 0, w: W, h: H });
  return canvas;
}

function paintWindow(ctx, rng) {
  // Sky and sea seen through the arch.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(90, 440);
  ctx.lineTo(90, 220);
  ctx.quadraticCurveTo(255, 60, 420, 220);
  ctx.lineTo(420, 440);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 60, 0, 440);
  sky.addColorStop(0, PALETTE.skyDark);
  sky.addColorStop(0.55, PALETTE.skyStorm);
  sky.addColorStop(0.56, PALETTE.seaDeep);
  sky.addColorStop(1, PALETTE.seaLight);
  ctx.fillStyle = sky;
  ctx.fillRect(60, 60, 400, 400);
  // Heavy cloud bellies.
  for (let i = 0; i < 10; i += 1) {
    blotch(ctx, rng, rng.range(90, 420), rng.range(90, 210), rng.range(70, 150), rng.range(22, 44),
      rng.pick(['#4a5d6b', '#6b7d8c', '#39494f']), 0.35);
  }
  // The supply ship, small and far, riding the swell.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.moveTo(300, 330);
  ctx.lineTo(392, 330);
  ctx.lineTo(380, 348);
  ctx.lineTo(312, 348);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(338, 292, 5, 40);
  ctx.beginPath();
  ctx.moveTo(343, 296);
  ctx.lineTo(372, 314);
  ctx.lineTo(343, 314);
  ctx.closePath();
  ctx.fill();
  // Waves: loose pale strokes.
  ctx.strokeStyle = 'rgba(220,235,240,0.5)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 9; i += 1) {
    const y = 360 + i * 9;
    ctx.beginPath();
    ctx.moveTo(90 + rng.range(0, 40), y);
    ctx.bezierCurveTo(180, y - 6, 300, y + 6, 420, y - 2);
    ctx.stroke();
  }
  ctx.restore();

  // The wooden arch frame and crossbars.
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(90, 440);
  ctx.lineTo(90, 220);
  ctx.quadraticCurveTo(255, 60, 420, 220);
  ctx.lineTo(420, 440);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(255, 78);
  ctx.lineTo(255, 440);
  ctx.moveTo(90, 300);
  ctx.lineTo(420, 300);
  ctx.stroke();
  // Window ledge.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(74, 440, 362, 16);
}

function paintJar(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 26);
  ctx.quadraticCurveTo(x - 4, y, x + 10, y - 2);
  ctx.lineTo(x + 22, y - 2);
  ctx.quadraticCurveTo(x + 36, y, x + 32, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 6, y + 4, 5, 16);
}

// ---- the living frame ------------------------------------------------------

let backdrop = null;
let backdropSeed = null;

function getBackdrop(seed) {
  if (!backdrop || backdropSeed !== seed) {
    backdrop = paintBackdrop(makeRng(seed));
    backdropSeed = seed;
  }
  return backdrop;
}

function drawRain(ctx, world) {
  // Rain streaks across the window, placed by time so a frozen frame is fixed.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(90, 440);
  ctx.lineTo(90, 220);
  ctx.quadraticCurveTo(255, 60, 420, 220);
  ctx.lineTo(420, 440);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(210,228,238,0.55)';
  ctx.lineWidth = 1.6;
  const t = world.time;
  for (let i = 0; i < 46; i += 1) {
    const seed = i * 137.5;
    const x = 90 + ((seed * 7.3 + t * 60) % 330);
    const y = 70 + ((seed * 3.1 + t * 340) % 370);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLantern(ctx, world) {
  const lit = world.flags.lanternLit;
  const flicker = lit ? 0.86 + Math.sin(world.time * 9.3) * 0.07 + Math.sin(world.time * 23.7) * 0.05 : 0;
  const x = 1010;
  const y = 300;
  if (lit) {
    // Warm halo and a beam out through the window to the sea.
    const halo = ctx.createRadialGradient(x, y, 10, x, y, 260);
    halo.addColorStop(0, `rgba(255, 217, 122, ${0.5 * flicker})`);
    halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 260, y - 260, 520, 520);
    const sweep = Math.sin(world.time * 0.45) * 60;
    ctx.save();
    ctx.globalAlpha = 0.28 * flicker;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(255 + sweep, 180);
    ctx.lineTo(255 + sweep, 380);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Stand, brass cage, glass and (when lit) flame.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y + 92);
  ctx.lineTo(x, y + 150);
  ctx.stroke();
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.ellipse(x, y + 152, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.ellipse(x, y - 78, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? `rgba(255, 236, 170, ${0.92 * flicker})` : 'rgba(150, 180, 190, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 70);
  ctx.quadraticCurveTo(x - 44, y, x - 30, y + 78);
  ctx.lineTo(x + 30, y + 78);
  ctx.quadraticCurveTo(x + 44, y, x + 34, y - 70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 5;
  for (const dx of [-34, 0, 34]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.9, y - 74);
    ctx.lineTo(x + dx * 0.85, y + 80);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y - 72, 36, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 80, 32, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (lit) {
    ctx.fillStyle = `rgba(255, 190, 60, ${0.95 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(x, y + 52);
    ctx.quadraticCurveTo(x - 16, y + 8, x, y - 34 - Math.sin(world.time * 7) * 4);
    ctx.quadraticCurveTo(x + 16, y + 8, x, y + 52);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChest(ctx, world) {
  const open = world.flags.chestOpen;
  const x = 800;
  const y = 470;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 66, 130, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3a1e';
  wobbly(ctx, [[x - 110, y + 60], [x + 110, y + 60], [x + 110, y - 10], [x - 110, y - 10]], true);
  ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  wobbly(ctx, [[x - 110, y - 10], [x + 110, y - 10], [x + 104, y - 34], [x - 104, y - 34]], true);
  ctx.fill();
  if (open) {
    // Lid swung back, wick visible inside until taken.
    ctx.fillStyle = '#7a5636';
    wobbly(ctx, [[x - 110, y - 34], [x + 110, y - 34], [x + 96, y - 96], [x - 96, y - 96]], true);
    ctx.fill();
    ctx.fillStyle = '#2c1c0e';
    ctx.fillRect(x - 100, y - 34, 200, 26);
    if (!world.flags.wickTaken) drawWickIcon(ctx, x, y - 18, 1);
  } else {
    ctx.fillStyle = '#7a5636';
    ctx.beginPath();
    ctx.ellipse(x, y - 34, 108, 26, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x - 14, y - 22, 28, 34);
    ctx.beginPath();
    ctx.arc(x, y - 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#2c2118';
    ctx.fill();
  }
  ctx.strokeStyle = '#3a2818';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 110, y - 10, 220, 70);
}

function drawWickIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#e8c47a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0.4, Math.PI * 2 - 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0.4, Math.PI * 2 - 0.4);
  ctx.stroke();
  ctx.restore();
}

function drawKey(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-12, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(10, 9);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 9);
  ctx.stroke();
  ctx.restore();
}

function drawOilCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#8c8f96';
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.lineTo(-16, -8);
  ctx.quadraticCurveTo(0, -20, 16, -8);
  ctx.lineTo(16, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e7178';
  ctx.fillRect(-5, -24, 10, 8);
  ctx.strokeStyle = '#6e7178';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.quadraticCurveTo(30, -14, 28, 2);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-12, -4, 10, 10);
  ctx.restore();
}

function drawMira(ctx, world) {
  const m = world.mira;
  const bob = Math.sin(m.bob) * 3;
  const x = m.x;
  const ground = 560;
  const facing = m.facing;
  ctx.save();
  ctx.translate(x, ground + bob * 0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long skirt, swaying a little as she walks.
  const sway = Math.sin(m.bob) * 4;
  ctx.fillStyle = PALETTE.miraDress;
  wobbly(ctx, [[-16, -92], [16, -92], [30 + sway, 0], [-30 + sway, 0]], true);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.beginPath();
  ctx.moveTo(-16, -92);
  ctx.lineTo(16, -92);
  ctx.lineTo(12, -60);
  ctx.lineTo(-12, -60);
  ctx.closePath();
  ctx.fill();
  // Shawl and arms.
  ctx.fillStyle = PALETTE.miraShawl;
  wobbly(ctx, [[-20, -128], [20, -128], [15, -92], [-15, -92]], true);
  ctx.fill();
  const armSwing = Math.sin(m.bob) * 5;
  ctx.strokeStyle = PALETTE.miraShawl;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16 * facing, -120);
  ctx.lineTo(-26 * facing, -96 + armSwing);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16 * facing, -120);
  ctx.lineTo(26 * facing, -96 - armSwing);
  ctx.stroke();
  // Head, hair bun, face.
  ctx.fillStyle = PALETTE.miraSkin;
  ctx.beginPath();
  ctx.arc(0, -146, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraHair;
  ctx.beginPath();
  ctx.arc(0, -150, 18, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-4, -166, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, -166, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.arc(-6 * facing, -146, 1.8, 0, Math.PI * 2);
  ctx.arc(6 * facing, -146, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a34a3a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -138, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // A small brass lantern charm at her belt.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(10 * facing, -84, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHotspot(ctx, world, hotspot, time) {
  const x = hotspot.dynamic ? world.mira.x : hotspot.x;
  const y = hotspot.dynamic ? 480 : hotspot.y;
  const pulse = 0.55 + Math.sin(time * 2.4 + x * 0.01) * 0.25;
  const hovered = world.hoverId === hotspot.id;
  const focused = hotspots(world)[world.focusIndex]?.id === hotspot.id;
  const active = hovered || focused;

  ctx.save();
  ctx.strokeStyle = active ? '#ffe9a8' : `rgba(255, 217, 122, ${pulse})`;
  ctx.lineWidth = active ? 3.5 : 2.5;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 22;
  ctx.beginPath();
  ctx.arc(x, y, hotspot.r * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // A small sparkle dot orbiting the ring.
  const a = time * 1.4 + x;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x + Math.cos(a) * hotspot.r * 0.42, y + Math.sin(a) * hotspot.r * 0.42, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (active) {
    // Label chip above the hotspot.
    ctx.font = '600 17px system-ui, sans-serif';
    const label = hotspot.label;
    const width = ctx.measureText(label).width + 26;
    const lx = Math.max(8, Math.min(W - width - 8, x - width / 2));
    const ly = y - hotspot.r * 0.42 - 42;
    ctx.fillStyle = 'rgba(20, 28, 38, 0.88)';
    ctx.beginPath();
    ctx.roundRect(lx, ly, width, 30, 15);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f2e3c2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + width / 2, ly + 16);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDialogue(ctx, world) {
  const d = world.dialogue;
  if (!d) return;
  // The dialogue sits high on the wall, clear of the floor, the chest and
  // Mira, so the scene stays fully visible while someone is speaking.
  const boxX = 440;
  const boxY = 64;
  const boxW = 700;
  const boxH = 100;
  ctx.save();
  ctx.fillStyle = 'rgba(24, 20, 14, 0.88)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.glow;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(d.speaker.toUpperCase(), boxX + 24, boxY + 28);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '19px Georgia, serif';
  wrapText(ctx, d.text, boxX + 24, boxY + 58, boxW - 48, 26);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, lineY);
}

function drawInventory(ctx, world) {
  const stripY = 592;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 22, 30, 0.92)';
  ctx.fillRect(0, stripY, W, H - stripY);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, stripY, W, 2);
  ctx.fillStyle = '#c9b184';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 24, stripY + 30);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#8b93a3';
  ctx.fillText('Click an item, then click the lantern or the chest · Tab cycles hotspots · M mutes', 24, stripY + 58);
  // Slots on the right.
  const slotSize = 52;
  const gap = 12;
  const total = 3 * slotSize + 2 * gap;
  let sx = W - 24 - total;
  const ids = ['key', 'oil', 'wick'];
  for (const id of ids) {
    const has = world.inventory.includes(id);
    const selected = world.selected === id;
    ctx.fillStyle = selected ? 'rgba(217, 164, 65, 0.35)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(sx, stripY + 12, slotSize, slotSize, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd97a' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    if (has) {
      ctx.save();
      ctx.translate(sx + slotSize / 2, stripY + 12 + slotSize / 2);
      if (id === 'key') drawKey(ctx, 0, 0);
      if (id === 'oil') drawOilCan(ctx, 0, 0);
      if (id === 'wick') drawWickIcon(ctx, 0, 0, 1.4);
      ctx.restore();
      ctx.fillStyle = '#f2e3c2';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].name, sx + slotSize / 2, stripY + 12 + slotSize + 16);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('·', sx + slotSize / 2, stripY + 12 + slotSize / 2 + 7);
    }
    sx += slotSize + gap;
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 24, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 600 26px Georgia, serif';
  ctx.fillText('A point-and-click tale of storm and light', W / 2, 190);
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('Mira and the Lantern', W / 2, 280);
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('of Gull Rock', W / 2, 352);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 392);
  ctx.lineTo(W / 2 + 220, 392);
  ctx.stroke();
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('The supply ship comes tonight, and the great lantern is dark.', W / 2, 436);
  ctx.fillText('Find the key, the oil and the wick — and light the way home.', W / 2, 468);
  const pulse = 0.6 + Math.sin(world.time * 2.2) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('— Click anywhere to begin —', W / 2, 540);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8b93a3';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Mouse to explore · Tab to cycle hotspots · 1–3 to pick an item · M to mute', W / 2, 600);
  ctx.restore();
}

function drawWin(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 56px Georgia, serif';
  ctx.fillText('The Light Is Lit', W / 2, 250);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The beam sweeps the black water, and the supply ship turns for home.', W / 2, 306);
  ctx.fillText('Gull Rock will not go dark tonight.', W / 2, 338);
  const minutes = Math.floor(world.playSeconds / 60);
  const seconds = Math.floor(world.playSeconds % 60).toString().padStart(2, '0');
  ctx.fillStyle = '#c9b184';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Finished in ${minutes}:${seconds} · ${world.clicks} clicks · all three treasures found`, W / 2, 392);
  const pulse = 0.6 + Math.sin(world.time * 2.2) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('— Click to play again —', W / 2, 470);
  ctx.restore();
}

/** Paint one frame of the game onto ctx. */
export function drawFrame(ctx, world) {
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(getBackdrop(world.seed), 0, 0);
  drawRain(ctx, world);
  // Loose items still lying in the room.
  if (!world.flags.keyTaken) drawKey(ctx, 1165, 330);
  if (!world.flags.oilTaken) drawOilCan(ctx, 190, 470);
  drawChest(ctx, world);
  drawLantern(ctx, world);
  drawMira(ctx, world);
  for (const h of hotspots(world)) drawHotspot(ctx, world, h, world.time);
  drawParticles(ctx, world);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'win') drawWin(ctx, world);
}
