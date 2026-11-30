// Emberfall — the wolves: spawn at night, hunt the player, fear the fire.
// A wolf is a grey silhouette with glowing eyes; it circles just outside
// campfire light and lunges when the player is exposed.
import { CONFIG } from './config.js';
import { phaseOf } from './world.js';

export function createWolf(x, y, day) {
  return {
    x, y,
    hp: CONFIG.wolfHp + Math.floor(day / 3),
    speed: CONFIG.wolfSpeed + Math.min(26, day * 3),
    state: 'stalk', // stalk | chase | flee | attack
    attackCooldown: 0,
    hurtFlash: 0,
    kx: 0, ky: 0, // knockback velocity
    howl: 0,
    phase: Math.random() * Math.PI * 2,
  };
}

// Spawn wolves for the night: at the edge of the camera view, away from fire.
export function spawnNightWolves(world, player, wolves, rng, events) {
  const count = CONFIG.wolfSpawnPerNight + Math.floor(world.day / 2);
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = 560 + rng() * 260;
    const x = player.x + Math.cos(ang) * dist;
    const y = player.y + Math.sin(ang) * dist;
    if (x < 60 || x > CONFIG.worldW - 60 || y < 60 || y > CONFIG.worldH - 60) continue;
    wolves.push(createWolf(x, y, world.day));
    spawned += 1;
  }
  if (spawned > 0) events.push({ type: 'howl', label: 'Wolves howl in the dark...' });
  return spawned;
}

export function updateWolves(wolves, player, world, dt, events) {
  const phase = phaseOf(world);
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    if (wolf.hurtFlash > 0) wolf.hurtFlash -= dt;
    if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
    wolf.howl = Math.max(0, wolf.howl - dt);

    // Knockback decays.
    wolf.x += wolf.kx * dt;
    wolf.y += wolf.ky * dt;
    wolf.kx *= 0.86;
    wolf.ky *= 0.86;

    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;

    // Fire fear: a lit campfire (or the player's torch) pushes wolves back.
    let nearestFire = Infinity;
    for (const f of world.campfires) {
      nearestFire = Math.min(nearestFire, Math.hypot(wolf.x - f.x, wolf.y - f.y));
    }
    const torchRadius = player.hasTorch ? CONFIG.torchLightRadius : 0;
    const fireScared = nearestFire < CONFIG.wolfAvoidFireRadius || dist < torchRadius * 0.55;

    if (phase !== 'night' && phase !== 'dusk') {
      // Day: wolves slink away and despawn at the edge.
      wolf.state = 'flee';
      wolf.x -= (dx / dist) * wolf.speed * 0.7 * dt;
      wolf.y -= (dy / dist) * wolf.speed * 0.7 * dt;
      continue;
    }
    if (fireScared && wolf.state !== 'attack') {
      wolf.state = 'flee';
      // Back away from the fire, circling the player at the light's edge.
      const away = nearestFire < CONFIG.wolfAvoidFireRadius && world.campfires.length > 0
        ? Math.atan2(wolf.y - world.campfires[0].y, wolf.x - world.campfires[0].x)
        : Math.atan2(wolf.y - player.y, wolf.x - player.x);
      const circle = Math.sin(wolf.phase + performance.now() / 900) * 0.6;
      wolf.x += Math.cos(away + circle) * wolf.speed * 0.8 * dt;
      wolf.y += Math.sin(away + circle) * wolf.speed * 0.8 * dt;
      continue;
    }
    // Hunt: close in, then bite.
    wolf.state = dist > 300 ? 'stalk' : 'chase';
    const speed = wolf.state === 'chase' ? wolf.speed * 1.25 : wolf.speed * 0.8;
    wolf.x += (dx / dist) * speed * dt;
    wolf.y += (dy / dist) * speed * dt;
    if (dist < 34) {
      wolf.state = 'attack';
      if (wolf.attackCooldown <= 0) {
        wolf.attackCooldown = CONFIG.wolfAttackCooldown;
        // Bite: import is avoided (circular); the main loop calls hurtPlayer.
        events.push({ type: 'bite', wolf, amount: CONFIG.wolfDamage });
      }
    }
  }
  // Remove the dead and the ones that fled far off in daylight.
  for (let i = wolves.length - 1; i >= 0; i--) {
    const w = wolves[i];
    if (w.hp <= 0) { wolves.splice(i, 1); continue; }
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (phase === 'day' && d > 900) wolves.splice(i, 1);
  }
}
