// Emberfall — crafting and building.
// Crafting spends one resource to save another: wood + stone become a
// campfire that keeps the wolves off; berries become cooked food at a fire.
// Building (key B) places campfires and walls on the ground.
import { CONFIG } from './config.js';
import { addItem, removeItem } from './player.js';
import { isBlocked } from './world.js';

// Can the player afford this recipe right now?
export function canCraft(player, recipeKey, world) {
  const recipe = CONFIG.recipes[recipeKey];
  if (!recipe) return { ok: false, reason: 'Unknown recipe' };
  for (const [item, n] of Object.entries(recipe.cost)) {
    if ((player.inventory[item] || 0) < n) return { ok: false, reason: `Need ${n} ${CONFIG.slotLabels[item]}` };
  }
  if (recipeKey === 'cooked') {
    const nearFire = world.campfires.some((f) => Math.hypot(f.x - player.x, f.y - player.y) < 150);
    if (!nearFire) return { ok: false, reason: 'Needs a campfire nearby' };
  }
  if (recipeKey === 'campfire' && player.inventory.campfire) return { ok: false, reason: 'Already carrying one' };
  return { ok: true };
}

// Spend the cost, grant the result. Returns a message for the toast.
export function craft(player, recipeKey, world, events) {
  const check = canCraft(player, recipeKey, world);
  if (!check.ok) return check.reason;
  const recipe = CONFIG.recipes[recipeKey];
  for (const [item, n] of Object.entries(recipe.cost)) removeItem(player, item, n);
  if (recipeKey === 'campfire') {
    // A crafted campfire goes into build mode so the player places it.
    player.inventory.campfire = 1;
    events.push({ type: 'craft', label: 'Campfire ready — press B to place it' });
    return 'Campfire ready — press B to place it';
  }
  addItem(player, recipe.gives, 1);
  if (recipeKey === 'spear') player.hasSpear = true;
  if (recipeKey === 'torch') player.hasTorch = true;
  if (recipeKey === 'wall') { /* walls stack in the inventory */ }
  events.push({ type: 'craft', label: `Crafted ${recipe.name}!` });
  return `Crafted ${recipe.name}!`;
}

// --- Building -------------------------------------------------------------
// Build mode state lives on the game object: { active, kind } where kind is
// 'campfire' | 'wall'. The ghost follows the mouse in world space.
export function buildGhostPosition(player, input, camera) {
  return { x: input.mouseX + camera.x, y: input.mouseY + camera.y };
}

export function canPlaceAt(world, player, kind, x, y) {
  if (Math.hypot(x - player.x, y - player.y) > 190) return { ok: false, reason: 'Too far — stand closer' };
  if (isBlocked(world, x, y, 10)) return { ok: false, reason: 'Blocked here' };
  if (kind === 'campfire' && (player.inventory.campfire || 0) < 1) return { ok: false, reason: 'No campfire crafted (press C)' };
  if (kind === 'wall' && (player.inventory.wall || 0) < 1) return { ok: false, reason: 'No wall crafted (press C)' };
  return { ok: true };
}

export function placeBuilding(world, player, kind, x, y, events) {
  const check = canPlaceAt(world, player, kind, x, y);
  if (!check.ok) return check.reason;
  if (kind === 'campfire') {
    removeItem(player, 'campfire', 1);
    world.campfires.push({ x, y, lit: true, fuel: 100, flicker: 0 });
    events.push({ type: 'build', x, y, label: 'Campfire built — the night fears it' });
    return 'Campfire built — the night fears it';
  }
  removeItem(player, 'wall', 1);
  world.walls.push({ x: Math.round(x / 52) * 52, y: Math.round(y / 52) * 52, hp: 3 });
  events.push({ type: 'build', x, y, label: 'Wall raised' });
  return 'Wall raised';
}

// Campfires burn down slowly; rain puts them out faster. Returns true if one died.
export function updateCampfires(world, dt, events) {
  let died = false;
  for (let i = world.campfires.length - 1; i >= 0; i--) {
    const f = world.campfires[i];
    f.flicker += dt;
    f.fuel -= dt * (world.weather === 'rain' ? 0.55 : 0.22);
    if (f.fuel <= 0) {
      world.campfires.splice(i, 1);
      events.push({ type: 'fireOut', x: f.x, y: f.y, label: 'Your campfire burned out!' });
      died = true;
    }
  }
  return died;
}
