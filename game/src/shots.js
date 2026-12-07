// Staged scenes for the screenshots: each one drives the real game into a
// fixed moment (real state, real dialogue, real inventory) and freezes time,
// so the frame a browser captures is exactly what a player would see there.
// ?shot=cover|attic|window|win&seed=7

import { addItem, say } from './world.js';

const SHOTS = {
  // The cover: the chest stands open, key and oil are in the satchel, Mira
  // has just found the storm wick, and the lantern waits to be lit.
  cover(world) {
    world.screen = 'play';
    world.flags.keyTaken = true;
    world.flags.oilTaken = true;
    world.flags.chestOpen = true;
    addItem(world, 'key');
    addItem(world, 'oil');
    world.selected = 'oil';
    world.mira.x = 640;
    world.mira.targetX = 640;
    world.mira.facing = 1;
    world.hoverId = 'lantern';
    say(world, 'Mira', 'The chest is open — and the lantern still waits for its oil.', 600);
  },
  // Mid-play at the workbench: the oil can is about to be picked up.
  attic(world) {
    world.screen = 'play';
    world.flags.keyTaken = true;
    addItem(world, 'key');
    addItem(world, 'oil');
    world.selected = 'key';
    world.mira.x = 320;
    world.mira.targetX = 320;
    world.mira.facing = -1;
    world.hoverId = 'oil';
    say(world, 'Mira', 'Lamp oil, almost full. Just what the lantern drinks.', 600);
  },
  // The opening beat: Mira at the storm window, the ship out on the water.
  window(world) {
    world.screen = 'play';
    world.flags.keyTaken = true;
    world.flags.oilTaken = true;
    addItem(world, 'key');
    addItem(world, 'oil');
    world.selected = null;
    world.mira.x = 430;
    world.mira.targetX = 430;
    world.mira.facing = -1;
    world.hoverId = 'window';
    say(world, 'Mira', 'The supply ship comes tonight — the light must burn.', 600);
  },
  // The win: the lantern burns, its beam on the sea, the ship turning home.
  win(world) {
    world.screen = 'win';
    world.flags.keyTaken = true;
    world.flags.oilTaken = true;
    world.flags.chestOpen = true;
    world.flags.wickTaken = true;
    world.flags.lanternOiled = true;
    world.flags.lanternLit = true;
    addItem(world, 'key');
    addItem(world, 'wick');
    world.selected = null;
    world.playSeconds = 147;
    world.clicks = 23;
    world.mira.x = 900;
    world.mira.targetX = 900;
    world.mira.facing = 1;
    say(world, 'Mira', "It's lit! The ship will see us home.", 600);
  },
};

/**
 * Put `world` into the named staged scene and freeze its clock, so the
 * captured frame is deterministic. Unknown names fall back to the cover.
 */
export function stageShot(name, world) {
  const stage = SHOTS[name] ?? SHOTS.cover;
  stage(world);
  world.time = 12.5;
  world.frozen = true;
  return name in SHOTS ? name : 'cover';
}

export function shotNames() {
  return Object.keys(SHOTS);
}
