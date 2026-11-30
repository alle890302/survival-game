// Emberfall — the world: terrain generation, the day/night clock, weather.
// The world is a fixed-size clearing ringed by mountains, scattered with
// trees, rocks, berry bushes and fibre tufts, plus one pond.
import { CONFIG } from './config.js';
import { makeRng, rngRange, rngInt, rngPick } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const W = CONFIG.worldW;
  const H = CONFIG.worldH;
  const world = {
    seed,
    time: 6, // seconds since dawn of day 1 (dayLength 90, dusk 12, night 48)
    day: 1,
    weather: 'clear', // clear | rain | fog
    weatherTimer: rngRange(rng, 25, 60),
    rainDrops: [],
    nodes: [], // harvestable resources
    decorations: [], // flowers, stumps, grass tufts (no collision)
    pond: { x: W * 0.72, y: H * 0.30, rx: 190, ry: 120 },
    mountains: [],
    campfires: [],
    walls: [],
  };

  // Mountain ring around the clearing (decorative, drawn at the edge).
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rngRange(rng, -0.08, 0.08);
    const r = rngRange(rng, 0.86, 0.99);
    world.mountains.push({
      x: W / 2 + Math.cos(a) * (W / 2) * r,
      y: H / 2 + Math.sin(a) * (H / 2) * r,
      w: rngRange(rng, 150, 320),
      h: rngRange(rng, 90, 210),
      snow: rng() < 0.6,
    });
  }

  const farFromPond = (x, y, pad) => {
    const dx = (x - world.pond.x) / (world.pond.rx + pad);
    const dy = (y - world.pond.y) / (world.pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const place = (minX, maxX, minY, maxY) => {
    for (let tries = 0; tries < 20; tries++) {
      const x = rngRange(rng, minX, maxX);
      const y = rngRange(rng, minY, maxY);
      if (farFromPond(x, y, 30)) return { x, y };
    }
    return { x: rngRange(rng, minX, maxX), y: rngRange(rng, minY, maxY) };
  };

  const counts = CONFIG.worldCounts;
  for (let i = 0; i < counts.trees; i++) {
    const p = place(90, W - 90, 90, H - 90);
    world.nodes.push({ kind: 'tree', x: p.x, y: p.y, hits: CONFIG.nodeStats.tree.hits, maxHits: CONFIG.nodeStats.tree.hits, variant: rngInt(rng, 0, 2), sway: rngRange(rng, 0, Math.PI * 2) });
  }
  for (let i = 0; i < counts.rocks; i++) {
    const p = place(90, W - 90, 90, H - 90);
    world.nodes.push({ kind: 'rock', x: p.x, y: p.y, hits: CONFIG.nodeStats.rock.hits, maxHits: CONFIG.nodeStats.rock.hits, variant: rngInt(rng, 0, 2) });
  }
  for (let i = 0; i < counts.bushes; i++) {
    const p = place(90, W - 90, 90, H - 90);
    world.nodes.push({ kind: 'bush', x: p.x, y: p.y, hits: CONFIG.nodeStats.bush.hits, maxHits: CONFIG.nodeStats.bush.hits, variant: rngInt(rng, 0, 1) });
  }
  for (let i = 0; i < counts.fibre; i++) {
    const p = place(90, W - 90, 90, H - 90);
    world.nodes.push({ kind: 'fibre', x: p.x, y: p.y, hits: CONFIG.nodeStats.fibre.hits, maxHits: CONFIG.nodeStats.fibre.hits, variant: rngInt(rng, 0, 2) });
  }
  for (let i = 0; i < counts.flowers; i++) {
    const p = place(70, W - 70, 70, H - 70);
    world.decorations.push({ kind: 'flower', x: p.x, y: p.y, color: rngPick(rng, ['#e86a8a', '#f2d06b', '#c9a7f5', '#f5f5f5']) });
  }
  for (let i = 0; i < counts.stumps; i++) {
    const p = place(90, W - 90, 90, H - 90);
    world.decorations.push({ kind: 'stump', x: p.x, y: p.y });
  }
  return world;
}

// --- Day / night clock -------------------------------------------------
// cycle = day + dusk + night. Returns 'day' | 'dusk' | 'night'.
export function phaseOf(world) {
  const t = world.time;
  if (t < CONFIG.dayLength) return 'day';
  if (t < CONFIG.dayLength + CONFIG.duskLength) return 'dusk';
  return 'night';
}

// 0 = high noon brightness, 1 = deep night darkness.
export function darknessOf(world) {
  const t = world.time;
  const day = CONFIG.dayLength;
  const dusk = CONFIG.duskLength;
  const night = CONFIG.nightLength;
  if (t < day * 0.75) return 0;
  if (t < day) return ((t - day * 0.75) / (day * 0.25)) * 0.25; // late afternoon
  if (t < day + dusk) return 0.25 + ((t - day) / dusk) * 0.55; // dusk falls
  if (t < day + dusk + night) return 0.8; // night
  return 0.8;
}

// Advance the clock; returns true when a new day dawned.
export function advanceClock(world, dt) {
  world.time += dt;
  const cycle = CONFIG.dayLength + CONFIG.duskLength + CONFIG.nightLength;
  if (world.time >= cycle) {
    world.time -= cycle;
    world.day += 1;
    return true;
  }
  return false;
}

// Clock label for the HUD, e.g. "Day 1 — 08:20" / "Night 1 — 23:40".
export function clockLabel(world) {
  const phase = phaseOf(world);
  const t = world.time;
  let hour;
  if (phase === 'day') hour = 6 + (t / CONFIG.dayLength) * 11; // 06:00 -> 17:00
  else if (phase === 'dusk') hour = 17 + ((t - CONFIG.dayLength) / CONFIG.duskLength) * 2;
  else hour = 19 + ((t - CONFIG.dayLength - CONFIG.duskLength) / CONFIG.nightLength) * 11;
  if (hour >= 24) hour -= 24;
  const hh = String(Math.floor(hour)).padStart(2, '0');
  const mm = String(Math.floor((hour % 1) * 60)).padStart(2, '0');
  const name = phase === 'night' ? 'Night' : phase === 'dusk' ? 'Dusk' : 'Day';
  return `${name} ${world.day} — ${hh}:${mm}`;
}

// --- Weather ------------------------------------------------------------
export function updateWeather(world, dt, rng) {
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    const roll = rng();
    world.weather = roll < 0.55 ? 'clear' : roll < 0.8 ? 'rain' : 'fog';
    world.weatherTimer = rngRange(rng, 30, 70);
  }
  if (world.weather === 'rain') {
    for (let i = 0; i < 3; i++) {
      world.rainDrops.push({ x: rngRange(rng, 0, CONFIG.canvasW), y: -10, speed: rngRange(rng, 420, 620) });
    }
  }
  for (const d of world.rainDrops) d.y += d.speed * dt;
  world.rainDrops = world.rainDrops.filter((d) => d.y < CONFIG.canvasH + 20);
  if (world.rainDrops.length > 220) world.rainDrops.length = 220;
}

// Nearest harvestable node within range of (x, y), or null.
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const n of world.nodes) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

// Is (x, y) blocked by a wall, campfire, node or pond edge?
export function isBlocked(world, x, y, radius) {
  for (const w of world.walls) {
    if (Math.abs(x - w.x) < 26 + radius && Math.abs(y - w.y) < 26 + radius) return true;
  }
  for (const f of world.campfires) {
    if (Math.hypot(x - f.x, y - f.y) < 26 + radius) return true;
  }
  for (const n of world.nodes) {
    if (n.kind === 'tree' || n.kind === 'rock') {
      if (Math.hypot(x - n.x, y - n.y) < 22 + radius) return true;
    }
  }
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  if (dx * dx + dy * dy < 0.92) return true;
  return false;
}
