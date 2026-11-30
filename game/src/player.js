// Emberfall — the survivor: movement, health/hunger, inventory, gather/attack.
// The player is a hooded survivor with a spear and a torch; everything they
// carry lives in the 8-slot inventory below.
import { CONFIG } from './config.js';
import { nearestNode, isBlocked, phaseOf } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // facing (mouse aim)
    moveAngle: -Math.PI / 2,
    hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100,
    inventory: { wood: 0, stone: 0, berries: 0, fibre: 0, cooked: 0, torch: 0, spear: 0, wall: 0 },
    selected: 0, // index into CONFIG.slots
    hasSpear: false,
    hasTorch: false,
    swing: 0, // swing animation timer (0..1)
    swingKind: 'none', // 'chop' | 'attack'
    gatherTarget: null,
    gatherProgress: 0,
    gatherFlash: 0,
    hurtFlash: 0,
    attackCooldown: 0,
    sprinting: false,
    moving: false,
    stepTimer: 0,
    dead: false,
    score: 0, // days survived + wolves beaten + resources gathered
    gathered: 0,
    wolvesBeaten: 0,
  };
}

// Add items to the inventory (clamped to a sane cap).
export function addItem(player, item, n) {
  player.inventory[item] = Math.min(999, (player.inventory[item] || 0) + n);
}

export function removeItem(player, item, n) {
  player.inventory[item] = Math.max(0, (player.inventory[item] || 0) - n);
}

export function updatePlayer(player, input, world, dt, events) {
  if (player.dead) return;
  const phase = phaseOf(world);

  // --- movement (WASD / arrows), sprint with Shift ----------------------
  let mx = 0, my = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;
  const moving = mx !== 0 || my !== 0;
  player.moving = moving;
  player.sprinting = moving && (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight')) && player.hunger > 5;
  if (moving) {
    const len = Math.hypot(mx, my);
    const speed = CONFIG.playerSpeed * (player.sprinting ? CONFIG.sprintMultiplier : 1);
    player.moveAngle = Math.atan2(my / len, mx / len);
    const nx = player.x + (mx / len) * speed * dt;
    const ny = player.y + (my / len) * speed * dt;
    if (!isBlocked(world, nx, player.y, CONFIG.playerRadius)) player.x = nx;
    if (!isBlocked(world, player.x, ny, CONFIG.playerRadius)) player.y = ny;
    player.x = Math.max(50, Math.min(CONFIG.worldW - 50, player.x));
    player.y = Math.max(50, Math.min(CONFIG.worldH - 50, player.y));
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      player.stepTimer = player.sprinting ? 0.22 : 0.34;
      events.push({ type: 'step', x: player.x, y: player.y });
    }
  }

  // --- aim follows the mouse --------------------------------------------
  player.angle = Math.atan2(input.mouseY - CONFIG.canvasH / 2, input.mouseX - CONFIG.canvasW / 2);

  // --- hunger / health ----------------------------------------------------
  let drain = phase === 'night' ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay;
  if (player.sprinting) drain += CONFIG.hungerDrainSprint;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - CONFIG.healthDrainStarving * dt);
  } else if (player.hunger > 60 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + CONFIG.healthRegenFed * dt);
  }
  if (player.hp <= 0) {
    player.dead = true;
    events.push({ type: 'died' });
  }

  // --- timers ---------------------------------------------------------------
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 3.2);
  if (player.gatherFlash > 0) player.gatherFlash -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.attackCooldown > 0) player.attackCooldown -= dt;

  // --- gathering (hold E near a node) --------------------------------------
  const node = nearestNode(world, player.x, player.y, CONFIG.gatherRange);
  if (input.keys.has('KeyE') && node) {
    player.gatherTarget = node;
    player.gatherProgress += dt / CONFIG.gatherTime;
    player.swing = Math.max(player.swing, 0.7);
    player.swingKind = 'chop';
    if (player.gatherProgress >= 1) {
      player.gatherProgress = 0;
      harvestNode(player, node, world, events);
    }
  } else {
    player.gatherTarget = null;
    player.gatherProgress = 0;
  }
}

// One harvest hit: damage the node, yield its resource, sparkle + float text.
export function harvestNode(player, node, world, events) {
  node.hits -= 1;
  const stat = CONFIG.nodeStats[node.kind];
  for (const [item, n] of Object.entries(stat.yield)) addItem(player, item, n);
  player.gathered += 1;
  player.score += 1;
  player.gatherFlash = 0.25;
  events.push({ type: 'gather', x: node.x, y: node.y, label: `+${Object.values(stat.yield)[0]} ${stat.label}`, kind: node.kind });
  if (node.hits <= 0) {
    const i = world.nodes.indexOf(node);
    if (i >= 0) world.nodes.splice(i, 1);
    events.push({ type: 'nodeGone', x: node.x, y: node.y, kind: node.kind });
  }
}

// Spear / hand attack in the aim direction. Returns true if it swung.
export function attack(player, wolves, events) {
  if (player.attackCooldown > 0 || player.dead) return false;
  player.attackCooldown = CONFIG.attackCooldown;
  player.swing = 1;
  player.swingKind = 'attack';
  const reach = player.hasSpear ? CONFIG.attackRange + 34 : CONFIG.attackRange - 12;
  const damage = player.hasSpear ? 2 : 1;
  let hitAny = false;
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (d > reach + 18) continue;
    const ang = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    let diff = Math.abs(ang - player.angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.attackArc) continue;
    wolf.hp -= damage;
    wolf.hurtFlash = 0.25;
    wolf.kx = Math.cos(ang) * 260;
    wolf.ky = Math.sin(ang) * 260;
    events.push({ type: 'hit', x: wolf.x, y: wolf.y, label: `-${damage}`, hitStop: true });
    hitAny = true;
    if (wolf.hp <= 0) {
      player.wolvesBeaten += 1;
      player.score += 10;
      addItem(player, 'berries', 2);
      addItem(player, 'fibre', 2);
      events.push({ type: 'wolfDown', x: wolf.x, y: wolf.y, label: 'Wolf down! +2 berries +2 fibre' });
    }
  }
  if (!hitAny) events.push({ type: 'swing', x: player.x + Math.cos(player.angle) * 40, y: player.y + Math.sin(player.angle) * 40 });
  return true;
}

// Eat cooked food (key Q or slot 5 click): restores hunger, then health.
export function eatFood(player, events) {
  if (player.inventory.cooked <= 0 || player.hunger >= player.maxHunger) return false;
  removeItem(player, 'cooked', 1);
  player.hunger = Math.min(player.maxHunger, player.hunger + CONFIG.eatRestore);
  events.push({ type: 'eat', x: player.x, y: player.y - 20, label: `+${CONFIG.eatRestore} hunger` });
  return true;
}

// Damage the player (wolf bite). Returns true if it hurt.
export function hurtPlayer(player, amount, events) {
  if (player.dead || player.hurtFlash > 0.25) return false;
  player.hp = Math.max(0, player.hp - amount);
  player.hurtFlash = 0.5;
  events.push({ type: 'hurt', x: player.x, y: player.y - 24, label: `-${amount}` });
  if (player.hp <= 0) {
    player.dead = true;
    events.push({ type: 'died' });
  }
  return true;
}
