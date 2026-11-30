// Emberfall — Survive the Long Night: the game loop and the wiring.
// main.js owns the game object, the update step, the render step and the
// keyboard/mouse glue. The simulation lives in world/player/creatures/
// craft; the drawing lives in render; the ?shot= states live in shots.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { createWorld, advanceClock, phaseOf, updateWeather, clockLabel } from './world.js';
import { createPlayer, updatePlayer, attack, eatFood, hurtPlayer } from './player.js';
import { spawnNightWolves, updateWolves } from './creatures.js';
import { craft, canCraft, placeBuilding, buildGhostPosition, updateCampfires } from './craft.js';
import { createInput } from './input.js';
import {
  drawGround, drawNodes, drawBuildings, drawWolf, drawWolfEyes, drawPlayer,
  drawParticles, drawLighting, drawWeather, drawHUD, drawCraftMenu, drawBuildGhost,
} from './render.js';
import { applyShot, runSelftest } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261201');
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const rng = makeRng(seed * 7 + 13);
const player = createPlayer(CONFIG.worldW / 2, CONFIG.worldH / 2 + 120);
const input = createInput(canvas);

const game = {
  world, player, rng, input,
  wolves: [],
  particles: [],
  floaters: [],
  toasts: [],
  camera: { x: 0, y: 0 },
  frame: 0,
  frozen: false,
  craftOpen: false,
  craftSelected: 0,
  buildMode: false,
  buildKind: 'wall',
  hitStop: 0,
  nightSpawned: false,
  started: false,
  step, render,
};

function toast(label, seconds) {
  game.toasts.push({ label, life: seconds || 3.2, maxLife: seconds || 3.2 });
  if (game.toasts.length > 4) game.toasts.shift();
}

function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const s = (speed || 90) * (0.4 + rng() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      life: 0.5 + rng() * 0.4, maxLife: 0.9,
      size: 2 + rng() * 2.5, color,
    });
  }
}

function floater(x, y, label, color) {
  game.floaters.push({ x, y, label, life: 1.1, maxLife: 1.1, color: color || '#ffe9b0' });
}

// Turn simulation events into particles, floaters and toasts.
function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'gather') {
      burst(e.x, e.y - 10, '#ffe08a', 8, 70);
      floater(e.x, e.y - 34, e.label);
    } else if (e.type === 'nodeGone') {
      burst(e.x, e.y, '#c9a86a', 10, 90);
    } else if (e.type === 'hit') {
      burst(e.x, e.y, '#ff6b5e', 10, 120);
      floater(e.x, e.y - 26, e.label, '#ff8a7a');
      game.hitStop = 0.07;
    } else if (e.type === 'wolfDown') {
      burst(e.x, e.y, '#ffb020', 16, 130);
      floater(e.x, e.y - 30, e.label);
      toast(e.label);
    } else if (e.type === 'bite') {
      hurtPlayer(player, e.amount, events);
    } else if (e.type === 'hurt') {
      floater(e.x, e.y, e.label, '#ff6b5e');
      burst(player.x, player.y - 10, '#ff6b5e', 8, 100);
    } else if (e.type === 'craft') {
      toast(e.label);
      burst(player.x, player.y - 14, '#ffe08a', 8, 70);
    } else if (e.type === 'build') {
      toast(e.label);
      burst(e.x, e.y - 10, '#a8743c', 10, 80);
    } else if (e.type === 'howl') {
      toast(e.label, 4);
    } else if (e.type === 'fireOut') {
      toast(e.label, 4);
      floater(e.x, e.y - 30, 'Fire out!', '#ff8a7a');
    } else if (e.type === 'eat') {
      floater(e.x, e.y, e.label, '#8fc25e');
    } else if (e.type === 'step') {
      game.particles.push({ x: e.x, y: e.y + 12, vx: 0, vy: -8, life: 0.4, maxLife: 0.4, size: 2, color: 'rgba(200,190,150,0.7)' });
    } else if (e.type === 'died') {
      toast('The long night took you...', 5);
    }
  }
}

// One fixed update step. `silent` skips toasts during the selftest.
function step(dt, silent) {
  const events = [];
  const phaseBefore = phaseOf(world);

  updatePlayer(player, input, world, dt, events);
  updateWolves(game.wolves, player, world, dt, events);
  updateCampfires(world, dt, events);
  updateWeather(world, dt, rng);

  // Day/night transitions: wolves arrive at nightfall, dawn brings relief.
  const dawned = advanceClock(world, dt);
  const phaseAfter = phaseOf(world);
  if (phaseBefore !== 'night' && phaseAfter === 'night' && !game.nightSpawned) {
    game.nightSpawned = true;
    spawnNightWolves(world, player, game.wolves, rng, events);
  }
  if (phaseAfter === 'day' && phaseBefore !== 'day') game.nightSpawned = false;
  if (dawned) {
    player.score += 25;
    if (!silent) toast(`Day ${world.day} — you survived the night! (+25)`, 4);
  }

  if (!silent) handleEvents(events);
  else {
    // Selftest still needs bites to land: apply them directly.
    for (const e of events) if (e.type === 'bite') hurtPlayer(player, e.amount, []);
  }

  // Particles / floaters / toasts.
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) { f.y -= 34 * dt; f.life -= dt; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);

  // Camera follows the player, clamped to the world.
  game.camera.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.canvasW, player.x - CONFIG.canvasW / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.canvasH, player.y - CONFIG.canvasH / 2));
  game.frame += 1;
}

// --- Input glue (menus, clicks, hotkeys) ------------------------------------
function handleToggles() {
  const jp = input.justPressed;
  if (jp.has('KeyC') || jp.has('Escape')) {
    if (game.buildMode) { game.buildMode = false; }
    else game.craftOpen = !game.craftOpen;
    if (game.craftOpen) game.craftSelected = 0;
  }
  if (jp.has('KeyB') && !game.craftOpen) {
    game.buildMode = !game.buildMode;
    if (game.buildMode) {
      game.buildKind = (player.inventory.campfire || 0) > 0 ? 'campfire' : 'wall';
    }
  }
  if (jp.has('KeyQ')) eatFood(player, []);
  if (jp.has('KeyR') && player.dead) restart();
  // Number keys 1-8: select an inventory slot; in the craft menu, craft.
  for (let i = 0; i < 8; i++) {
    if (jp.has(`Digit${i + 1}`)) {
      if (game.craftOpen) {
        const key = Object.keys(CONFIG.recipes)[i];
        if (key) {
          const msg = craft(player, key, world, []);
          toast(msg);
          if (canCraft(player, key, world).ok === false && key !== 'campfire') { /* keep menu open */ }
        }
      } else {
        player.selected = i;
      }
    }
  }
  if (game.craftOpen) {
    if (jp.has('ArrowDown')) game.craftSelected = Math.min(Object.keys(CONFIG.recipes).length - 1, game.craftSelected + 1);
    if (jp.has('ArrowUp')) game.craftSelected = Math.max(0, game.craftSelected - 1);
    if (jp.has('Enter')) {
      const key = Object.keys(CONFIG.recipes)[game.craftSelected];
      const msg = craft(player, key, world, []);
      toast(msg);
    }
  }
}

function handleClick() {
  if (!input.clicked) return;
  const { x, y } = input.clickedAt;
  // Inventory bar click selects a slot.
  const slotSize = 62;
  const gap = 8;
  const barW = CONFIG.slots.length * (slotSize + gap) - gap;
  const bx = (CONFIG.canvasW - barW) / 2;
  const by = CONFIG.canvasH - slotSize - 14;
  if (y >= by && y <= by + slotSize && x >= bx && x <= bx + barW) {
    player.selected = Math.min(7, Math.floor((x - bx) / (slotSize + gap)));
    return;
  }
  if (game.craftOpen) {
    // Click a recipe row to craft it.
    const pw = 560;
    const px = (CONFIG.canvasW - pw) / 2;
    const py = (CONFIG.canvasH - 430) / 2;
    const keys = Object.keys(CONFIG.recipes);
    for (let i = 0; i < keys.length; i++) {
      const ry = py + 96 + i * 62;
      if (y >= ry && y <= ry + 54 && x >= px + 18 && x <= px + pw - 18) {
        toast(craft(player, keys[i], world, []));
        return;
      }
    }
    return;
  }
  if (game.buildMode) {
    const ghost = buildGhostPosition(player, input, game.camera);
    const msg = placeBuilding(world, player, game.buildKind, ghost.x, ghost.y, []);
    toast(msg);
    return;
  }
  // Otherwise: attack toward the mouse.
  const events = [];
  attack(player, game.wolves, events);
  handleEvents(events);
}

function restart() {
  const w = createWorld(seed);
  Object.assign(world, w);
  const p = createPlayer(CONFIG.worldW / 2, CONFIG.worldH / 2 + 120);
  Object.assign(player, p);
  game.wolves.length = 0;
  game.particles.length = 0;
  game.floaters.length = 0;
  game.toasts.length = 0;
  game.nightSpawned = false;
  toast('Day 1 — gather wood and stone before nightfall!', 5);
}

// --- Render -------------------------------------------------------------------
function render() {
  const { camera } = game;
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, camera, world, game.frame);
  drawNodes(ctx, world, game.frame);
  drawBuildings(ctx, world, game.frame);
  // Wolves and the player, drawn in depth order.
  const actors = [
    ...game.wolves.map((w) => ({ y: w.y, draw: () => drawWolf(ctx, w, game.frame) })),
    { y: player.y, draw: () => drawPlayer(ctx, player, game.frame) },
  ].sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();
  drawParticles(ctx, game.particles, game.floaters);
  ctx.restore();
  drawLighting(ctx, world, player, camera);
  drawWolfEyes(ctx, game);
  drawWeather(ctx, world);
  if (game.buildMode) {
    drawBuildGhost(ctx, game, buildGhostPosition(player, input, camera));
  }
  drawHUD(ctx, game);
  if (game.craftOpen) drawCraftMenu(ctx, game);
}

// --- Boot -----------------------------------------------------------------------
if (!game.started) {
  game.started = true;
  toast('Day 1 — gather wood and stone before nightfall!', 5);
}

if (shotName) {
  applyShot(game, shotName);
  render();
} else if (selftest) {
  const out = runSelftest(game);
  render();
  // Keep the loop running so the page stays alive for --dump-dom.
  setInterval(() => { render(); }, 100);
} else {
  render(); // first frame synchronously, so a screenshot never catches a blank page
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (game.hitStop > 0) {
      game.hitStop -= dt;
    } else if (!game.frozen) {
      handleToggles();
      handleClick();
      step(dt, false);
    }
    render();
    input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Expose the game for debugging and for the selftest harness.
window.__game = game;
window.__clockLabel = clockLabel;
