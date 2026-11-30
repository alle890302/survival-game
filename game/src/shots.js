// Emberfall — deterministic screenshot states (?shot=) and the scripted
// selftest (?selftest=1). Shot states freeze the game after setup so the
// headless screenshot is the same every run.
import { CONFIG } from './config.js';
import { attack, eatFood } from './player.js';
import { spawnNightWolves } from './creatures.js';
import { craft, placeBuilding } from './craft.js';
import { advanceClock, phaseOf } from './world.js';

function stockPlayer(player, items) {
  for (const [item, n] of Object.entries(items)) player.inventory[item] = n;
  player.hasSpear = (player.inventory.spear || 0) > 0;
  player.hasTorch = (player.inventory.torch || 0) > 0;
}

function buildWallRow(world, cx, cy, n) {
  world.walls = [];
  for (let i = 0; i < n; i++) {
    world.walls.push({ x: cx + (i - (n - 1) / 2) * 52, y: cy, hp: 3 });
  }
}

// Apply one of the four deterministic screenshot states.
export function applyShot(game, name) {
  const { world, player } = game;
  game.frame = 120; // fixed animation frame: fire, sway and bob are stable
  game.frozen = true;
  game.weather = 'clear';
  world.weather = 'clear';
  world.rainDrops = [];
  game.wolves.length = 0;
  game.particles.length = 0;
  game.floaters.length = 0;
  game.toasts.length = 0;
  game.craftOpen = false;
  game.buildMode = false;

  if (name === 'night') {
    // COVER: night, campfire glow, wolves at the light's edge, spear + torch,
    // walls behind the player, full HUD.
    world.day = 1;
    world.time = CONFIG.dayLength + CONFIG.duskLength + 14;
    player.x = 1300; player.y = 950;
    player.angle = -Math.PI / 2 + 0.5;
    player.hp = 82; player.hunger = 64;
    player.score = 37;
    stockPlayer(player, { wood: 12, stone: 8, berries: 6, fibre: 4, cooked: 3, torch: 1, spear: 1, wall: 2 });
    world.campfires = [{ x: 1360, y: 900, lit: true, fuel: 90, flicker: 1.3 }];
    buildWallRow(world, 1300, 1030, 5);
    // Three wolves closing in at the campfire's light edge.
    const spots = [
      { x: 1520, y: 860, state: 'stalk' },
      { x: 1210, y: 790, state: 'chase' },
      { x: 1470, y: 1060, state: 'stalk' },
    ];
    for (const s of spots) {
      const w = { x: s.x, y: s.y, hp: 3, speed: 118, state: s.state, attackCooldown: 0, hurtFlash: 0, kx: 0, ky: 0, howl: 0, phase: 1.2 };
      game.wolves.push(w);
    }
    // A few embers rising from the fire.
    for (let i = 0; i < 8; i++) {
      game.particles.push({ x: 1360 + (i % 3) * 8 - 8, y: 880 - i * 6, vx: 0, vy: -14, life: 1, maxLife: 1, size: 2.5, color: '#ffb020' });
    }
  } else if (name === 'day') {
    // Bright day: chopping a tree, berry bush + rocks nearby, a wall built.
    world.day = 1;
    world.time = 22;
    player.x = 1300; player.y = 950;
    player.angle = -0.4;
    player.hp = 96; player.hunger = 88;
    player.score = 12;
    stockPlayer(player, { wood: 6, stone: 3, berries: 4, fibre: 2, cooked: 0, torch: 0, spear: 0, wall: 1 });
    // Put a tree right in front of the player, mid-chop.
    const tree = { kind: 'tree', x: 1380, y: 920, hits: 2, maxHits: 3, variant: 0, sway: 0.5 };
    world.nodes.unshift(tree);
    player.gatherTarget = tree;
    player.gatherProgress = 0.6;
    player.swing = 0.7;
    player.swingKind = 'chop';
    world.nodes.unshift({ kind: 'bush', x: 1200, y: 860, hits: 2, maxHits: 2, variant: 1 });
    world.nodes.unshift({ kind: 'rock', x: 1440, y: 1040, hits: 4, maxHits: 4, variant: 1 });
    buildWallRow(world, 1180, 1060, 3);
    game.floaters.push({ x: 1380, y: 880, label: '+2 Wood', life: 1, maxLife: 1, color: '#ffe9b0' });
    for (let i = 0; i < 6; i++) {
      game.particles.push({ x: 1370 + i * 4, y: 930 - i * 2, vx: 0, vy: 0, life: 1, maxLife: 1, size: 3, color: '#c9a86a' });
    }
  } else if (name === 'craft') {
    // Day 2 morning: crafting menu open, campfire already placed, full pack.
    world.day = 2;
    world.time = 12;
    player.x = 1300; player.y = 950;
    player.angle = -Math.PI / 2;
    player.hp = 100; player.hunger = 71;
    player.score = 64;
    stockPlayer(player, { wood: 9, stone: 7, berries: 8, fibre: 5, cooked: 2, torch: 1, spear: 1, wall: 3 });
    world.campfires = [{ x: 1400, y: 880, lit: true, fuel: 80, flicker: 2.1 }];
    buildWallRow(world, 1240, 1040, 4);
    game.craftOpen = true;
    game.craftSelected = 0;
  } else if (name === 'hunt') {
    // Dusk combat: spear thrust, hit flash, damage number, low hunger.
    world.day = 1;
    world.time = CONFIG.dayLength + 3;
    player.x = 1300; player.y = 950;
    player.angle = -0.5;
    player.hp = 58; player.hunger = 22;
    player.score = 41;
    stockPlayer(player, { wood: 4, stone: 2, berries: 1, fibre: 1, cooked: 1, torch: 1, spear: 1, wall: 0 });
    player.swing = 0.65;
    player.swingKind = 'attack';
    world.campfires = [{ x: 1200, y: 1040, lit: true, fuel: 70, flicker: 0.7 }];
    const wolf = { x: 1370, y: 905, hp: 1, speed: 118, state: 'attack', attackCooldown: 0.4, hurtFlash: 0.22, kx: 60, ky: -20, howl: 0, phase: 0.4 };
    game.wolves.push(wolf);
    game.floaters.push({ x: 1370, y: 860, label: '-2', life: 1, maxLife: 1, color: '#ff6b5e' });
    for (let i = 0; i < 10; i++) {
      game.particles.push({ x: 1352 + (i % 5) * 6, y: 900 + Math.floor(i / 5) * 8, vx: 0, vy: 0, life: 1, maxLife: 1, size: 3, color: i % 2 ? '#ffe08a' : '#ff6b5e' });
    }
  }
  // Centre the camera on the player for the shot.
  game.camera.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.canvasW, player.x - CONFIG.canvasW / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.canvasH, player.y - CONFIG.canvasH / 2));
}

// --- Selftest ---------------------------------------------------------------
// Scripted transitions run synchronously on load; results land in
// window.__selftest and in #selftest-output for headless --dump-dom.
export function runSelftest(game) {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: detail || '' });
  const { world, player, input } = game;
  const events = [];

  try {
    // 1. Movement: hold D for a second, the player must move right.
    const x0 = player.x;
    input.keys.add('KeyD');
    for (let i = 0; i < 60; i++) game.step(1 / 60, true);
    input.keys.delete('KeyD');
    check('movement', player.x > x0 + 50, `x ${x0.toFixed(0)} -> ${player.x.toFixed(0)}`);

    // 2. Gather: stand next to a tree, hold E, wood must increase.
    const tree = world.nodes.find((n) => n.kind === 'tree');
    player.x = tree.x - 40; player.y = tree.y;
    const wood0 = player.inventory.wood;
    input.keys.add('KeyE');
    for (let i = 0; i < 240; i++) game.step(1 / 60, true);
    input.keys.delete('KeyE');
    check('gather', player.inventory.wood > wood0, `wood ${wood0} -> ${player.inventory.wood}`);

    // 3. Craft: give materials, craft a torch.
    player.inventory.wood = 10; player.inventory.fibre = 5;
    const msg = craft(player, 'torch', world, events);
    check('craft', player.inventory.torch === 1 && player.hasTorch, msg);

    // 4. Build: craft a campfire, place it.
    player.inventory.wood = 10; player.inventory.stone = 10;
    craft(player, 'campfire', world, events);
    const fires0 = world.campfires.length;
    const placed = placeBuilding(world, player, 'campfire', player.x + 60, player.y, events);
    check('build', world.campfires.length === fires0 + 1, placed);

    // 5. Wolf spawn at night.
    world.time = CONFIG.dayLength + CONFIG.duskLength + 5;
    const wolves0 = game.wolves.length;
    const spawned = spawnNightWolves(world, player, game.wolves, game.rng, events);
    check('wolf-spawn', game.wolves.length > wolves0 && spawned > 0, `spawned ${spawned}`);

    // 6. Day/night transition: advance past the night into a new day.
    const day0 = world.day;
    let sawNight = phaseOf(world) === 'night';
    for (let i = 0; i < 60 * 60; i++) { // up to 60s of clock
      const dawned = advanceClock(world, 1 / 60);
      if (phaseOf(world) === 'night') sawNight = true;
      if (dawned) break;
    }
    check('day-night', sawNight && world.day === day0 + 1, `day ${day0} -> ${world.day}, night seen: ${sawNight}`);

    // 7. Attack: a wolf in front of the spear takes damage.
    const wolf = { x: player.x + 40, y: player.y, hp: 3, speed: 100, state: 'chase', attackCooldown: 0, hurtFlash: 0, kx: 0, ky: 0, howl: 0, phase: 0 };
    game.wolves.push(wolf);
    player.angle = 0;
    player.attackCooldown = 0;
    attack(player, game.wolves, events);
    check('attack', wolf.hp < 3, `wolf hp 3 -> ${wolf.hp}`);

    // 8. Eat: cooked food restores hunger.
    player.inventory.cooked = 2;
    player.hunger = 50;
    const ate = eatFood(player, events);
    check('eat', ate && player.hunger > 50, `hunger 50 -> ${player.hunger.toFixed(0)}`);

    // 9. No errors: the game object is still intact and renderable.
    check('no-errors', typeof game.render === 'function', 'render fn present');
  } catch (err) {
    results.push({ name: 'exception', ok: false, detail: String(err && err.message || err) });
  }
  const pass = results.every((r) => r.ok);
  const out = { pass, results };
  window.__selftest = out;
  const el = document.getElementById('selftest-output');
  if (el) el.textContent = JSON.stringify(out);
  document.title = pass ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  return out;
}
