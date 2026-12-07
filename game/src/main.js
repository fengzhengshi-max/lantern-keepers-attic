// Boot, input and the frame loop for Mira and the Lantern of Gull Rock.
// The canvas is a fixed 1280x720 logical stage; CSS scales it to the window.
// With ?shot=<name> the game stages one frozen scene and paints a single
// frame, which is how the screenshots are taken: real code, real state.

import { FIELD, activateHotspot, freshWorld, hitTest, hotspots, restart, say, startGame, step, useSelectedOn, walkTo } from './world.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import { toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const world = freshWorld(seed);

function announce(text) {
  if (status) status.textContent = text;
}

/** Convert a pointer event to logical stage coordinates. */
function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function inventorySlotAt(point) {
  if (point.y < 604 || point.y > 668) return null;
  const slotSize = 52;
  const gap = 12;
  const total = 3 * slotSize + 2 * gap;
  let sx = FIELD.width - 24 - total;
  const ids = ['key', 'oil', 'wick'];
  for (const id of ids) {
    if (point.x >= sx && point.x <= sx + slotSize) return id;
    sx += slotSize + gap;
  }
  return null;
}

function onPointerDown(event) {
  unlockAudio();
  const point = toStage(event);
  if (world.screen === 'title') {
    startGame(world);
    announce('The game has begun. Find the brass key, the lamp oil and the storm wick.');
    return;
  }
  if (world.screen === 'win') {
    restart(world);
    announce('A new game has begun.');
    return;
  }
  const slot = inventorySlotAt(point);
  if (slot) {
    if (world.inventory.includes(slot)) {
      world.selected = world.selected === slot ? null : slot;
      announce(world.selected ? `Selected ${slot}. Click the lantern or the chest to use it.` : 'Item put away.');
    }
    return;
  }
  const hotspot = hitTest(world, point.x, point.y);
  if (hotspot) {
    activateHotspot(world, hotspot);
    announce(`${hotspot.label}. ${hotspot.hint}`);
    return;
  }
  walkTo(world, point.x);
}

function onPointerMove(event) {
  const point = toStage(event);
  const hotspot = hitTest(world, point.x, point.y);
  const id = hotspot ? hotspot.id : null;
  if (id !== world.hoverId) {
    world.hoverId = id;
    canvas.style.cursor = id ? 'pointer' : 'default';
    if (hotspot) announce(`${hotspot.label}. ${hotspot.hint}`);
  }
}

function onKeyDown(event) {
  if (event.key === 'm' || event.key === 'M') {
    const muted = toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
    return;
  }
  if (world.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    startGame(world);
    event.preventDefault();
    return;
  }
  if (world.screen === 'win' && (event.key === 'Enter' || event.key === ' ')) {
    restart(world);
    event.preventDefault();
    return;
  }
  if (world.screen !== 'play') return;
  const list = hotspots(world);
  if (event.key === 'Tab') {
    event.preventDefault();
    world.focusIndex = (world.focusIndex + (event.shiftKey ? list.length - 1 : 1)) % list.length;
    const h = list[world.focusIndex];
    world.hoverId = h.id;
    announce(`${h.label}. ${h.hint}`);
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    const h = list[world.focusIndex];
    if (h) activateHotspot(world, h);
    return;
  }
  if (event.key === 'Escape') {
    world.dialogue = null;
    world.selected = null;
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    restart(world);
    return;
  }
  const digit = ['1', '2', '3'].indexOf(event.key);
  if (digit !== -1) {
    const ids = ['key', 'oil', 'wick'];
    const id = ids[digit];
    if (world.inventory.includes(id)) {
      world.selected = world.selected === id ? null : id;
      announce(world.selected ? `Selected ${id}.` : 'Item put away.');
    }
  }
}

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('keydown', onKeyDown);
canvas.tabIndex = 0;

if (shot) {
  // Screenshot mode: stage the scene, paint one frame, stop.
  stageShot(shot, world);
  drawFrame(ctx, world);
  document.title = `Mira and the Lantern of Gull Rock — ${shot}`;
} else {
  // Normal play: a fixed-step loop at 60 updates a second.
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      step(world, STEP);
      accumulator -= STEP;
    }
    drawFrame(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A handle for automated play-testing from the console.
window.__game = { world, hotspots, useSelectedOn, say };
