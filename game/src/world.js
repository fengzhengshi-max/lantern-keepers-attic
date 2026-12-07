// The game's state, its hotspots and the little puzzle that makes it complete:
// find the brass key, find the lamp oil, open the sea chest, take the storm
// wick, oil the great lantern and light it before the supply ship arrives.
// Nothing here draws anything; render.js paints this state.

import { playClick, playClunk, playIgnite, playPickup, playStep, playWin } from './audio.js';

export const FIELD = { width: 1280, height: 720, floorY: 520 };

// Where Mira stands on the floor, and how far she may walk.
export const WALK = { minX: 120, maxX: 1180, speed: 260 };

export const ITEMS = {
  key: { id: 'key', name: 'Brass Key', blurb: 'Heavy, warm from the hook. It opens the old sea chest.' },
  oil: { id: 'oil', name: 'Lamp Oil', blurb: 'Lamp oil, almost full. Just what the lantern drinks.' },
  wick: { id: 'wick', name: 'Storm Wick', blurb: 'A thick storm wick, waxed against the damp.' },
};

export function freshWorld(seed) {
  return {
    seed,
    screen: 'title', // title | play | win
    time: 0,
    frozen: false,
    playSeconds: 0,
    clicks: 0,
    mira: { x: 640, targetX: 640, facing: 1, bob: 0, stepAt: 0 },
    inventory: [],
    selected: null,
    flags: {
      keyTaken: false,
      oilTaken: false,
      chestOpen: false,
      wickTaken: false,
      lanternOiled: false,
      lanternLit: false,
    },
    dialogue: null, // { speaker, text, until }
    hoverId: null,
    focusIndex: 0,
    particles: [],
    winAt: null,
    startedAt: null,
    hint: '',
  };
}

export function say(world, speaker, text, seconds = 6) {
  world.dialogue = { speaker, text, until: world.time + seconds };
}

export function addItem(world, id) {
  if (!world.inventory.includes(id)) world.inventory.push(id);
  world.selected = id;
}

function sparkle(world, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + (Math.random() - 0.5) * 46,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 24,
      vy: -18 - Math.random() * 30,
      life: 0.9 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

// ---- hotspots ------------------------------------------------------------
// Each hotspot knows where it lives, when it can be used and what happens.
// The renderer draws them from this same list, so what you see is clickable.

export function hotspots(world) {
  const f = world.flags;
  const list = [
    {
      id: 'window',
      label: 'Storm Window',
      x: 255, y: 255, r: 150,
      icon: 'sea',
      hint: 'Rain hammers the glass. Somewhere out there, the supply ship.',
      act() {
        say(world, 'Mira', f.lanternLit
          ? 'There she is — the supply ship, safe in the light.'
          : 'The supply ship comes tonight, and the great lantern is dark. The light must burn.');
      },
    },
    {
      id: 'lantern',
      label: 'The Great Lantern',
      x: 1010, y: 300, r: 120,
      icon: 'lamp',
      hint: f.lanternLit ? 'The great lantern burns steady and gold.' : 'The great lantern, cold and dark.',
      act() {
        if (f.lanternLit) {
          say(world, 'Mira', 'Burn steady, old friend. Burn all night.');
          return;
        }
        if (!f.lanternOiled) {
          say(world, 'Mira', 'The lantern is dry as bone. It needs lamp oil first.');
          return;
        }
        if (!f.wickTaken) {
          say(world, 'Mira', 'No wick, no flame. The sea chest should hold a storm wick.');
          return;
        }
        f.lanternLit = true;
        world.winAt = world.time + 1.4;
        sparkle(world, 1010, 300, 26, '#ffd97a');
        playIgnite();
        say(world, 'Mira', "It's lit! The ship will see us home.");
      },
    },
    {
      id: 'chest',
      label: 'Old Sea Chest',
      x: 800, y: 470, r: 110,
      icon: 'chest',
      hint: f.chestOpen ? 'The sea chest stands open.' : 'The old sea chest, locked tight.',
      act() {
        if (f.chestOpen) {
          say(world, 'Mira', 'Empty now, but for the smell of salt and tar.');
          return;
        }
        if (!f.keyTaken) {
          say(world, 'Mira', 'Locked tight. The brass key by the door should fit.');
          return;
        }
        f.chestOpen = true;
        playClunk();
        sparkle(world, 800, 460, 18, '#e8c47a');
        say(world, 'Mira', 'The key fits! And look — a storm wick, waxed against the damp.');
      },
    },
    {
      id: 'wick',
      label: 'Storm Wick',
      x: 800, y: 452, r: 60,
      icon: 'wick',
      visible: () => f.chestOpen && !f.wickTaken,
      hint: 'A thick storm wick, waxed against the damp.',
      act() {
        f.wickTaken = true;
        addItem(world, 'wick');
        playPickup();
        sparkle(world, 800, 452, 14, '#fff2c0');
        say(world, 'Mira', 'Storm wick, safe in my pocket. Now the lantern.');
      },
    },
    {
      id: 'key',
      label: 'Brass Key',
      x: 1165, y: 330, r: 55,
      icon: 'key',
      visible: () => !f.keyTaken,
      hint: 'The brass key, hanging by the door.',
      act() {
        f.keyTaken = true;
        addItem(world, 'key');
        playPickup();
        sparkle(world, 1165, 330, 14, '#ffd97a');
        say(world, 'Mira', 'The brass key — it opens the old sea chest.');
      },
    },
    {
      id: 'oil',
      label: 'Lamp Oil',
      x: 190, y: 470, r: 60,
      icon: 'oil',
      visible: () => !f.oilTaken,
      hint: 'A can of lamp oil on the workbench.',
      act() {
        f.oilTaken = true;
        addItem(world, 'oil');
        playPickup();
        sparkle(world, 190, 470, 14, '#ffd97a');
        say(world, 'Mira', 'Lamp oil, almost full. Just what the lantern drinks.');
      },
    },
    {
      id: 'mira',
      label: 'Mira',
      x: 0, y: 0, r: 70, // follows Mira; positioned per frame in hitTest
      icon: 'talk',
      dynamic: true,
      hint: 'Mira, keeper of Gull Rock light.',
      act() {
        const lines = [
          'Father kept this light for thirty years. Tonight it is mine.',
          'Key, oil, wick — then the lantern. One thing at a time.',
          'The gulls went quiet an hour ago. The storm is close.',
        ];
        const line = lines[world.clicks % lines.length];
        say(world, 'Mira', line);
      },
    },
  ];
  return list.filter((h) => (h.visible ? h.visible() : true));
}

/** The hotspot under a point, or null. Mira's hotspot follows her. */
export function hitTest(world, x, y) {
  const list = hotspots(world);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    const hx = h.dynamic ? world.mira.x : h.x;
    const hy = h.dynamic ? 480 : h.y;
    const dx = x - hx;
    const dy = y - hy;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

/** Clicking empty floor sends Mira walking there. */
export function walkTo(world, x) {
  const target = Math.max(WALK.minX, Math.min(WALK.maxX, x));
  world.mira.targetX = target;
  world.mira.facing = target >= world.mira.x ? 1 : -1;
}

/** Use the selected inventory item on a hotspot, where that makes sense. */
export function useSelectedOn(world, hotspot) {
  const selected = world.selected;
  if (!selected) return false;
  if (hotspot.id === 'lantern' && selected === 'oil' && !world.flags.lanternOiled) {
    world.flags.lanternOiled = true;
    world.inventory = world.inventory.filter((id) => id !== 'oil');
    world.selected = world.inventory[0] ?? null;
    playPickup();
    sparkle(world, 1010, 300, 16, '#ffd97a');
    say(world, 'Mira', 'Oil in the lantern. Now it needs a wick to burn.');
    return true;
  }
  if (hotspot.id === 'chest' && selected === 'key' && !world.flags.chestOpen) {
    hotspot.act();
    return true;
  }
  return false;
}

export function activateHotspot(world, hotspot) {
  world.clicks += 1;
  playClick();
  walkTo(world, hotspot.dynamic ? world.mira.x : hotspot.x);
  if (!useSelectedOn(world, hotspot)) hotspot.act();
  world.hint = hotspot.hint;
}

/** Advance the world by dt seconds. */
export function step(world, dt) {
  if (world.frozen) return;
  world.time += dt;
  if (world.screen === 'play') world.playSeconds += dt;

  // Mira walks toward her target with a little bob.
  const m = world.mira;
  const dx = m.targetX - m.x;
  if (Math.abs(dx) > 4) {
    const move = Math.sign(dx) * Math.min(Math.abs(dx), WALK.speed * dt);
    m.x += move;
    m.facing = Math.sign(dx);
    m.bob += dt * 11;
    if (world.time - m.stepAt > 0.34) {
      m.stepAt = world.time;
      playStep();
    }
  } else {
    m.bob *= 0.85;
  }

  // Particles drift up and fade.
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 12 * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);

  // Dialogue fades on its own timer.
  if (world.dialogue && world.time > world.dialogue.until) world.dialogue = null;

  // A lit lantern means the game is won, shortly after.
  if (world.winAt !== null && world.time >= world.winAt && world.screen === 'play') {
    world.screen = 'win';
    playWin();
  }
}

export function startGame(world) {
  world.screen = 'play';
  world.startedAt = world.time;
  say(world, 'Mira', 'The supply ship comes tonight, and the great lantern is dark. The light must burn.');
}

export function restart(world) {
  const seed = world.seed;
  const fresh = freshWorld(seed);
  Object.assign(world, fresh);
  world.screen = 'play';
  say(world, 'Mira', 'Once more, from the top. The light must burn.');
}
