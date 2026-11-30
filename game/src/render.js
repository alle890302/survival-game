// Emberfall — everything the eye sees: the world, the survivor, the wolves,
// campfire light, weather, particles and the HUD. All art is drawn in code;
// there are no image assets anywhere in this game.
import { CONFIG } from './config.js';
import { darknessOf, phaseOf, clockLabel } from './world.js';
import { hash2 } from './random.js';

const TAU = Math.PI * 2;

// Offscreen canvas for the night-lighting pass.
let lightCanvas = null;
let lightCtx = null;

function getLightCanvas(w, h) {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = w;
    lightCanvas.height = h;
    lightCtx = lightCanvas.getContext('2d');
  }
  return lightCtx;
}

// --- Ground -----------------------------------------------------------------
export function drawGround(ctx, camera, world, frame) {
  const W = CONFIG.worldW;
  const H = CONFIG.worldH;
  // Grass base.
  ctx.fillStyle = '#5d8a43';
  ctx.fillRect(0, 0, W, H);
  // Mown texture patches (deterministic hash grid).
  const cell = 90;
  const x0 = Math.max(0, Math.floor(camera.x / cell) - 1);
  const x1 = Math.min(Math.ceil(W / cell), Math.ceil((camera.x + CONFIG.canvasW) / cell) + 1);
  const y0 = Math.max(0, Math.floor(camera.y / cell) - 1);
  const y1 = Math.min(Math.ceil(H / cell), Math.ceil((camera.y + CONFIG.canvasH) / cell) + 1);
  for (let gx = x0; gx < x1; gx++) {
    for (let gy = y0; gy < y1; gy++) {
      const h = hash2(gx, gy, world.seed);
      if (h < 0.45) {
        ctx.fillStyle = h < 0.22 ? '#557f3d' : '#67994d';
        ctx.fillRect(gx * cell, gy * cell, cell, cell);
      }
      // Grass blades.
      if (h > 0.55) {
        ctx.strokeStyle = '#4c7a38';
        ctx.lineWidth = 2;
        const bx = gx * cell + h * cell;
        const by = gy * cell + hash2(gy, gx, world.seed + 7) * cell;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - 3, by - 9);
        ctx.moveTo(bx + 5, by + 2);
        ctx.lineTo(bx + 8, by - 7);
        ctx.stroke();
      }
    }
  }
  // Pond.
  ctx.save();
  ctx.fillStyle = '#3f7fb5';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a9ccc';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 20, world.pond.y - 12, world.pond.rx * 0.72, world.pond.ry * 0.62, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = world.pond.y - 40 + i * 34 + Math.sin(frame * 0.02 + i * 2) * 3;
    ctx.beginPath();
    ctx.ellipse(world.pond.x, yy, 90 - i * 18, 7, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  // Mountains ringing the clearing.
  for (const m of world.mountains) {
    ctx.fillStyle = '#6d7d8c';
    ctx.beginPath();
    ctx.moveTo(m.x - m.w / 2, m.y + m.h / 2);
    ctx.lineTo(m.x, m.y - m.h / 2);
    ctx.lineTo(m.x + m.w / 2, m.y + m.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a6a79';
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - m.h / 2);
    ctx.lineTo(m.x + m.w / 2, m.y + m.h / 2);
    ctx.lineTo(m.x + m.w * 0.12, m.y + m.h / 2);
    ctx.closePath();
    ctx.fill();
    if (m.snow) {
      ctx.fillStyle = '#f2f6fa';
      ctx.beginPath();
      ctx.moveTo(m.x - m.w * 0.14, m.y - m.h * 0.22);
      ctx.lineTo(m.x, m.y - m.h / 2);
      ctx.lineTo(m.x + m.w * 0.14, m.y - m.h * 0.22);
      ctx.lineTo(m.x + m.w * 0.05, m.y - m.h * 0.12);
      ctx.lineTo(m.x - m.w * 0.05, m.y - m.h * 0.12);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// --- Resources ---------------------------------------------------------------
function drawTree(ctx, n, frame) {
  const sway = Math.sin(frame * 0.02 + n.sway) * 2;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(n.x - 5, n.y - 6, 10, 26);
  if (n.variant === 0) {
    // Pine: stacked triangles.
    ctx.fillStyle = n.hits < n.maxHits ? '#2f6b2f' : '#357a35';
    for (let i = 0; i < 3; i++) {
      const w = 52 - i * 13;
      const y = n.y - 14 - i * 22;
      ctx.beginPath();
      ctx.moveTo(n.x - w / 2 + sway * (i + 1) * 0.3, y);
      ctx.lineTo(n.x + sway * (i + 1) * 0.3, y - 30);
      ctx.lineTo(n.x + w / 2 + sway * (i + 1) * 0.3, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Oak: round canopy.
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath();
    ctx.arc(n.x + sway, n.y - 34, 30, 0, TAU);
    ctx.arc(n.x - 18 + sway, n.y - 20, 20, 0, TAU);
    ctx.arc(n.x + 18 + sway, n.y - 20, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#57a047';
    ctx.beginPath();
    ctx.arc(n.x - 8 + sway, n.y - 42, 14, 0, TAU);
    ctx.fill();
  }
  if (n.hits < n.maxHits) {
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`${n.hits}/${n.maxHits}`, n.x - 12, n.y - 58);
  }
}

function drawRock(ctx, n) {
  ctx.fillStyle = '#8b939c';
  ctx.beginPath();
  ctx.moveTo(n.x - 22, n.y + 8);
  ctx.lineTo(n.x - 14, n.y - 18);
  ctx.lineTo(n.x + 8, n.y - 24);
  ctx.lineTo(n.x + 24, n.y - 4);
  ctx.lineTo(n.x + 16, n.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aab3bd';
  ctx.beginPath();
  ctx.moveTo(n.x - 14, n.y - 18);
  ctx.lineTo(n.x + 8, n.y - 24);
  ctx.lineTo(n.x + 2, n.y - 6);
  ctx.lineTo(n.x - 10, n.y - 4);
  ctx.closePath();
  ctx.fill();
  if (n.hits < n.maxHits) {
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`${n.hits}/${n.maxHits}`, n.x - 12, n.y - 30);
  }
}

function drawBush(ctx, n, frame) {
  const bob = Math.sin(frame * 0.03 + n.x) * 1.5;
  ctx.fillStyle = '#2e6b2a';
  ctx.beginPath();
  ctx.arc(n.x, n.y - 6 + bob, 22, 0, TAU);
  ctx.arc(n.x - 14, n.y + bob, 14, 0, TAU);
  ctx.arc(n.x + 14, n.y + bob, 14, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d84a6e';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + n.variant;
    ctx.beginPath();
    ctx.arc(n.x + Math.cos(a) * 14, n.y - 6 + Math.sin(a) * 9 + bob, 4, 0, TAU);
    ctx.fill();
  }
}

function drawFibre(ctx, n, frame) {
  const sway = Math.sin(frame * 0.04 + n.y * 0.1) * 3;
  ctx.strokeStyle = '#8fc25e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    ctx.moveTo(n.x + i * 5, n.y + 4);
    ctx.quadraticCurveTo(n.x + i * 5 + sway, n.y - 12, n.x + i * 7 + sway * 1.4, n.y - 22 - Math.abs(i));
  }
  ctx.stroke();
}

export function drawNodes(ctx, world, frame) {
  const nodes = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const n of nodes) {
    if (n.kind === 'tree') drawTree(ctx, n, frame);
    else if (n.kind === 'rock') drawRock(ctx, n);
    else if (n.kind === 'bush') drawBush(ctx, n, frame);
    else drawFibre(ctx, n, frame);
  }
  for (const d of world.decorations) {
    if (d.kind === 'flower') {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.8, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7a5a36';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 14, 9, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#a8845a';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 10, 6, 0, 0, TAU);
      ctx.fill();
    }
  }
}

// --- Buildings ---------------------------------------------------------------
export function drawBuildings(ctx, world, frame) {
  for (const w of world.walls) {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(w.x - 26, w.y - 22, 52, 44);
    ctx.fillStyle = '#a8743c';
    ctx.fillRect(w.x - 26, w.y - 22, 52, 10);
    ctx.fillRect(w.x - 26, w.y - 2, 52, 10);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(w.x - 3, w.y - 22, 6, 44);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(w.x - 26, w.y - 26, 52, 5);
  }
  for (const f of world.campfires) {
    const flick = Math.sin(f.flicker * 9) * 3 + Math.sin(f.flicker * 23) * 1.5;
    // Stone ring.
    ctx.fillStyle = '#7d838a';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 24, f.y + Math.sin(a) * 16, 6, 0, TAU);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(f.x - 14, f.y + 6);
    ctx.lineTo(f.x + 14, f.y - 4);
    ctx.moveTo(f.x + 14, f.y + 6);
    ctx.lineTo(f.x - 14, f.y - 4);
    ctx.stroke();
    // Flame.
    const fh = 34 + flick;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 10 - fh);
    ctx.quadraticCurveTo(f.x + 16, f.y - 14, f.x + 8, f.y + 2);
    ctx.quadraticCurveTo(f.x - 8, f.y + 2, f.x - 16, f.y - 14);
    ctx.quadraticCurveTo(f.x - 6, f.y - 18, f.x, f.y - 10 - fh);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 8 - fh * 0.55);
    ctx.quadraticCurveTo(f.x + 8, f.y - 10, f.x + 4, f.y + 2);
    ctx.quadraticCurveTo(f.x - 4, f.y + 2, f.x - 8, f.y - 10);
    ctx.closePath();
    ctx.fill();
  }
}

// --- Creatures ----------------------------------------------------------------
export function drawWolf(ctx, wolf, frame) {
  const bob = Math.sin(frame * 0.18 + wolf.phase) * 2;
  const dir = wolf.state === 'flee' ? -1 : 1;
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  if (wolf.hurtFlash > 0) ctx.globalAlpha = 0.55 + Math.sin(frame * 1.2) * 0.25;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 24, 7, 0, 0, TAU);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#5b6068';
  ctx.beginPath();
  ctx.ellipse(0, 0 + bob * 0.4, 26, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#4a4f56';
  ctx.beginPath();
  ctx.ellipse(-8, -2 + bob * 0.4, 16, 10, 0, 0, TAU);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#4a4f56';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-24, -2);
  ctx.quadraticCurveTo(-36, -10 + bob, -30, -18 + bob);
  ctx.stroke();
  // Head.
  const hx = 24 * dir;
  ctx.fillStyle = '#5b6068';
  ctx.beginPath();
  ctx.arc(hx, -6 + bob * 0.4, 12, 0, TAU);
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#454a51';
  ctx.beginPath();
  ctx.moveTo(hx + 6 * dir, -8);
  ctx.lineTo(hx + 20 * dir, -3);
  ctx.lineTo(hx + 6 * dir, 0);
  ctx.closePath();
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#4a4f56';
  ctx.beginPath();
  ctx.moveTo(hx - 6, -14);
  ctx.lineTo(hx - 2, -24);
  ctx.lineTo(hx + 2, -14);
  ctx.moveTo(hx + 4, -15);
  ctx.lineTo(hx + 8, -25);
  ctx.lineTo(hx + 12, -14);
  ctx.closePath();
  ctx.fill();
  // Glowing eyes — the wolf's tell in the dark.
  ctx.fillStyle = wolf.state === 'attack' ? '#ff3b30' : '#ffb020';
  ctx.beginPath();
  ctx.arc(hx + 4 * dir, -9 + bob * 0.4, 2.6, 0, TAU);
  ctx.arc(hx + 9 * dir, -8 + bob * 0.4, 2.2, 0, TAU);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#454a51';
  ctx.lineWidth = 4;
  const legSwing = Math.sin(frame * 0.3 + wolf.phase) * 4;
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-14 + legSwing, 16);
  ctx.moveTo(14, 8);
  ctx.lineTo(14 - legSwing, 16);
  ctx.stroke();
  ctx.restore();
}

// --- The survivor -------------------------------------------------------------
export function drawPlayer(ctx, player, frame) {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.6 + Math.sin(frame * 1.4) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 18, 6, 0, 0, TAU);
  ctx.fill();
  const walkBob = player.moving ? Math.sin(frame * 0.35) * 2 : 0;
  // Cloak.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-16, -4 + walkBob, -8, -10);
  ctx.lineTo(8, -10);
  ctx.quadraticCurveTo(16, -4 + walkBob, 13, 14);
  ctx.quadraticCurveTo(0, 18, -13, 14);
  ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = '#4a2e1a';
  ctx.fillRect(-13, 4, 26, 4);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(6, 2, 8, 9);
  // Hood + face.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.arc(0, -16, 11, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(Math.cos(player.angle) * 3, -16 + Math.sin(player.angle) * 3, 7.5, 0, TAU);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(Math.cos(player.angle) * 4 - 2.5, -17 + Math.sin(player.angle) * 3, 1.4, 0, TAU);
  ctx.arc(Math.cos(player.angle) * 4 + 2.5, -17 + Math.sin(player.angle) * 3, 1.4, 0, TAU);
  ctx.fill();
  // Torch in the off hand (left of facing).
  if (player.hasTorch) {
    const tx = Math.cos(player.angle + 1.9) * 16;
    const ty = Math.sin(player.angle + 1.9) * 16;
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(player.angle + 1.9) * 12, ty + Math.sin(player.angle + 1.9) * 12 - 6);
    ctx.stroke();
    const fl = 5 + Math.sin(frame * 0.5) * 1.5;
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(tx + Math.cos(player.angle + 1.9) * 13, ty + Math.sin(player.angle + 1.9) * 13 - 8, fl, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(tx + Math.cos(player.angle + 1.9) * 13, ty + Math.sin(player.angle + 1.9) * 13 - 8, fl * 0.55, 0, TAU);
    ctx.fill();
  }
  // Spear / hand: swings with the attack animation.
  const swing = player.swing;
  const swingAngle = player.angle + (swing > 0 ? Math.sin(swing * Math.PI) * -0.9 : 0);
  const handX = Math.cos(player.angle) * 14;
  const handY = Math.sin(player.angle) * 14;
  if (player.hasSpear) {
    const sx = Math.cos(swingAngle);
    const sy = Math.sin(swingAngle);
    const reach = 46 + (swing > 0 ? Math.sin(swing * Math.PI) * 14 : 0);
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX - sx * 12, handY - sy * 12);
    ctx.lineTo(handX + sx * reach, handY + sy * reach);
    ctx.stroke();
    ctx.fillStyle = '#c9d4de';
    ctx.beginPath();
    ctx.moveTo(handX + sx * (reach + 12), handY + sy * (reach + 12));
    ctx.lineTo(handX + sx * reach - sy * 5, handY + sy * reach + sx * 5);
    ctx.lineTo(handX + sx * reach + sy * 5, handY + sy * reach - sx * 5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Bare hand / hatchet nub.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(handX, handY, 4.5, 0, TAU);
    ctx.fill();
  }
  // Gather progress ring.
  if (player.gatherTarget && player.gatherProgress > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -30, 14, -Math.PI / 2, -Math.PI / 2 + player.gatherProgress * TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Particles + floating texts ------------------------------------------------
export function drawParticles(ctx, particles, floaters) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.label, f.x, f.y);
    ctx.fillText(f.label, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// --- Lighting (night darkness + fire glow) --------------------------------------
export function drawLighting(ctx, world, player, camera) {
  const darkness = darknessOf(world);
  if (darkness <= 0.02 && world.weather !== 'fog') return;
  const lctx = getLightCanvas(CONFIG.canvasW, CONFIG.canvasH);
  lctx.clearRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(6, 8, 26, ${Math.min(0.88, darkness * 0.95)})`;
  lctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  lctx.globalCompositeOperation = 'destination-out';
  const cut = (sx, sy, r, strength) => {
    const g = lctx.createRadialGradient(sx, sy, 8, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.6, `rgba(0,0,0,${strength * 0.75})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(sx, sy, r, 0, TAU);
    lctx.fill();
  };
  // Campfire glow.
  for (const f of world.campfires) {
    const sx = f.x - camera.x;
    const sy = f.y - camera.y;
    cut(sx, sy, CONFIG.campfireLightRadius * (1 + Math.sin(f.flicker * 7) * 0.05), 0.96);
  }
  // Torch / player glow.
  const px = player.x - camera.x;
  const py = player.y - camera.y;
  cut(px, py, player.hasTorch ? CONFIG.torchLightRadius : CONFIG.playerLightRadius, player.hasTorch ? 0.9 : 0.55);
  ctx.drawImage(lightCanvas, 0, 0);
  // Stars when it is properly dark.
  if (darkness > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const sx = hash2(i, 3, world.seed) * CONFIG.canvasW;
      const sy = hash2(i, 11, world.seed) * CONFIG.canvasH * 0.6;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(i * 7));
      ctx.globalAlpha = tw * (darkness - 0.4);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

// --- Wolf eyes after the lighting pass ----------------------------------------
// A wolf's eyes glow in the dark: drawn AFTER the night overlay so the
// threat reads at a glance (and so the player can spot danger coming).
export function drawWolfEyes(ctx, game) {
  const { world, wolves, camera } = game;
  if (darknessOf(world) < 0.3) return;
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    const sx = wolf.x - camera.x;
    const sy = wolf.y - camera.y;
    if (sx < -40 || sx > CONFIG.canvasW + 40 || sy < -40 || sy > CONFIG.canvasH + 40) continue;
    const dir = wolf.state === 'flee' ? -1 : 1;
    const eyeColor = wolf.state === 'attack' ? '#ff3b30' : '#ffb020';
    // Head sits at +24*dir from the body centre; the eyes sit on the head.
    const hx = sx + 28 * dir;
    const hy = sy - 9;
    // Halo.
    const g = ctx.createRadialGradient(hx, hy, 1, hx, hy, 16);
    g.addColorStop(0, eyeColor);
    g.addColorStop(1, 'rgba(255,176,32,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(hx, hy, 16, 0, TAU);
    ctx.fill();
    // Two bright eye dots.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(hx, hy, 2.8, 0, TAU);
    ctx.arc(hx + 5 * dir, hy + 1, 2.4, 0, TAU);
    ctx.fill();
  }
}

// --- Weather ----------------------------------------------------------------------
export function drawWeather(ctx, world) {
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of world.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + 14);
    }
    ctx.stroke();
  }
  if (world.weather === 'fog' || phaseOf(world) === 'night') {
    ctx.fillStyle = world.weather === 'fog' ? 'rgba(200,205,215,0.10)' : 'rgba(120,140,180,0.05)';
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  }
}

// --- HUD ----------------------------------------------------------------------------
function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2a2f26';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label} ${Math.ceil(frac * 100)}`, x + 8, y + h - 5);
}

function drawItemIcon(ctx, item, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.4);
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(s * 0.42, 0, s * 0.2, 0, TAU);
    ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.36, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c7ced6';
    ctx.beginPath();
    ctx.arc(-s * 0.1, -s * 0.1, s * 0.18, 0, TAU);
    ctx.fill();
  } else if (item === 'berries') {
    ctx.fillStyle = '#d84a6e';
    for (const [dx, dy] of [[-0.18, 0.1], [0.18, 0.1], [0, -0.18]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, s * 0.2, 0, TAU);
      ctx.fill();
    }
  } else if (item === 'fibre') {
    ctx.strokeStyle = '#8fc25e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      ctx.moveTo(i * s * 0.22, s * 0.4);
      ctx.lineTo(i * s * 0.3, -s * 0.35);
    }
    ctx.stroke();
  } else if (item === 'cooked') {
    ctx.fillStyle = '#e8a34c';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.05, s * 0.34, s * 0.26, 0.4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.28, s * 0.12);
    ctx.lineTo(s * 0.42, s * 0.34);
    ctx.stroke();
  } else if (item === 'torch') {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, s * 0.4);
    ctx.lineTo(s * 0.1, -s * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(s * 0.14, -s * 0.28, s * 0.22, 0, TAU);
    ctx.fill();
  } else if (item === 'spear') {
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, s * 0.35);
    ctx.lineTo(s * 0.3, -s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#c9d4de';
    ctx.beginPath();
    ctx.moveTo(s * 0.45, -s * 0.45);
    ctx.lineTo(s * 0.22, -s * 0.2);
    ctx.lineTo(s * 0.45, -s * 0.18);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'wall') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-s * 0.4, -s * 0.3, s * 0.8, s * 0.6);
    ctx.fillStyle = '#a8743c';
    ctx.fillRect(-s * 0.4, -s * 0.3, s * 0.8, s * 0.18);
    ctx.fillRect(-s * 0.4, s * 0.12, s * 0.8, s * 0.18);
  }
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const { player, world, wolves } = game;
  const W = CONFIG.canvasW;

  // Top-left status panel.
  ctx.fillStyle = 'rgba(12,16,12,0.66)';
  ctx.fillRect(12, 12, 330, 118);
  ctx.strokeStyle = 'rgba(255,200,110,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 330, 118);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL', 24, 38);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(clockLabel(world), 24, 60);
  bar(ctx, 24, 70, 300, 20, player.hp / player.maxHp, player.hp < 30 ? '#e23b2e' : '#4caf50', 'Health', '');
  bar(ctx, 24, 98, 300, 20, player.hunger / player.maxHunger, player.hunger < 30 ? '#e07b1f' : '#f5a623', 'Hunger', '');

  // Top-right: score + wolves warning.
  ctx.fillStyle = 'rgba(12,16,12,0.66)';
  ctx.fillRect(W - 252, 12, 240, 62);
  ctx.strokeStyle = 'rgba(255,200,110,0.55)';
  ctx.strokeRect(W - 252, 12, 240, 62);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`Score ${player.score}  •  Days ${world.day}`, W - 240, 38);
  ctx.fillStyle = wolves.length > 0 ? '#ff6b5e' : '#b8e6a0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(wolves.length > 0 ? `! ${wolves.length} wolf${wolves.length > 1 ? 'ves' : ''} near!` : 'No wolves near', W - 240, 60);

  // Dusk warning banner.
  if (phaseOf(world) === 'dusk') {
    ctx.fillStyle = 'rgba(60,10,0,0.72)';
    ctx.fillRect(W / 2 - 260, 84, 520, 40);
    ctx.strokeStyle = '#ff9d2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 260, 84, 520, 40);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Night falls — wolves are coming!', W / 2, 111);
    ctx.textAlign = 'left';
  }

  // Toasts (centre, fading).
  let ty = 150;
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px system-ui, sans-serif';
  for (const t of game.toasts) {
    ctx.globalAlpha = Math.min(1, t.life / 1.2);
    ctx.fillStyle = 'rgba(12,16,12,0.75)';
    const tw = ctx.measureText(t.label).width + 28;
    ctx.fillRect(W / 2 - tw / 2, ty - 24, tw, 32);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(t.label, W / 2, ty);
    ty += 38;
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  // Bottom inventory bar (8 slots).
  const slotSize = 62;
  const gap = 8;
  const barW = CONFIG.slots.length * (slotSize + gap) - gap;
  const bx = (W - barW) / 2;
  const by = CONFIG.canvasH - slotSize - 14;
  ctx.fillStyle = 'rgba(12,16,12,0.66)';
  ctx.fillRect(bx - 10, by - 26, barW + 20, slotSize + 36);
  CONFIG.slots.forEach((item, i) => {
    const x = bx + i * (slotSize + gap);
    const selected = player.selected === i;
    ctx.fillStyle = selected ? 'rgba(255,200,110,0.9)' : 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, by, slotSize, slotSize);
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(x, by, slotSize, slotSize);
    drawItemIcon(ctx, item, x + slotSize / 2, by + slotSize / 2 - 6, 34);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const count = player.inventory[item] || 0;
    ctx.fillText(String(count), x + slotSize / 2, by + slotSize - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`${i + 1} ${CONFIG.slotLabels[item]}`, x + slotSize / 2, by - 8);
    ctx.textAlign = 'left';
  });
  // Campfire carried indicator.
  if ((player.inventory.campfire || 0) > 0) {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('Campfire ready — press B to place', bx, by - 32);
  }

  // Controls hint (bottom-left, small but legible).
  ctx.fillStyle = 'rgba(12,16,12,0.6)';
  ctx.fillRect(12, CONFIG.canvasH - 66, 348, 52);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD move • Mouse aim • Click attack • E gather', 22, CONFIG.canvasH - 44);
  ctx.fillText('C craft • B build • Q eat • 1-8 select • Shift sprint', 22, CONFIG.canvasH - 24);

  // Low hunger / hurt vignette.
  if (player.hunger < 25 || player.hurtFlash > 0) {
    const a = player.hurtFlash > 0 ? 0.22 + player.hurtFlash * 0.2 : 0.12 + 0.06 * Math.sin(game.frame * 0.1);
    const g = ctx.createRadialGradient(W / 2, CONFIG.canvasH / 2, CONFIG.canvasH * 0.35, W / 2, CONFIG.canvasH / 2, CONFIG.canvasH * 0.75);
    g.addColorStop(0, 'rgba(200,30,10,0)');
    g.addColorStop(1, `rgba(200,30,10,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, CONFIG.canvasH);
  }

  // Game over.
  if (player.dead) {
    ctx.fillStyle = 'rgba(5,5,12,0.78)';
    ctx.fillRect(0, 0, W, CONFIG.canvasH);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE LONG NIGHT TOOK YOU', W / 2, CONFIG.canvasH / 2 - 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`You survived ${world.day} day${world.day > 1 ? 's' : ''} • Score ${player.score}`, W / 2, CONFIG.canvasH / 2 + 14);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press R to try again', W / 2, CONFIG.canvasH / 2 + 52);
    ctx.textAlign = 'left';
  }
}

// --- Craft menu -----------------------------------------------------------------
export function drawCraftMenu(ctx, game) {
  const { player, world } = game;
  const W = CONFIG.canvasW;
  const H = CONFIG.canvasH;
  ctx.fillStyle = 'rgba(5,8,5,0.55)';
  ctx.fillRect(0, 0, W, H);
  const pw = 560;
  const ph = 430;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  ctx.fillStyle = '#1d2418';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CRAFTING', W / 2, py + 42);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6c8';
  ctx.fillText('Spend one resource to save another. Click a recipe or press its number.', W / 2, py + 68);
  ctx.textAlign = 'left';
  const keys = Object.keys(CONFIG.recipes);
  keys.forEach((key, i) => {
    const recipe = CONFIG.recipes[key];
    const y = py + 96 + i * 62;
    // Affordability.
    let afford = true;
    for (const [item, n] of Object.entries(recipe.cost)) {
      if ((player.inventory[item] || 0) < n) afford = false;
    }
    if (key === 'cooked') {
      afford = afford && world.campfires.some((f) => Math.hypot(f.x - player.x, f.y - player.y) < 150);
    }
    const sel = game.craftSelected === i;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.28)' : afford ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(px + 18, y, pw - 36, 54);
    ctx.strokeStyle = sel ? '#ffd166' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = sel ? 2.5 : 1;
    ctx.strokeRect(px + 18, y, pw - 36, 54);
    drawItemIcon(ctx, recipe.gives === 'campfire' ? 'torch' : recipe.gives, px + 48, y + 27, 34);
    ctx.fillStyle = afford ? '#fff' : '#9aa38f';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${recipe.name}`, px + 78, y + 24);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#c8d4b8';
    ctx.fillText(recipe.desc, px + 78, y + 44);
    const cost = Object.entries(recipe.cost).map(([it, n]) => `${n} ${CONFIG.slotLabels[it]}`).join(' + ');
    ctx.fillStyle = afford ? '#ffd166' : '#e07b6b';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(cost, px + pw - 34, y + 32);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#d8e6c8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('C / Esc close • Arrow keys + Enter also work', W / 2, py + ph - 16);
  ctx.textAlign = 'left';
}

// --- Build ghost ------------------------------------------------------------------
export function drawBuildGhost(ctx, game, ghost) {
  const { player } = game;
  const kind = game.buildKind;
  ctx.save();
  ctx.globalAlpha = 0.65;
  if (kind === 'campfire') {
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y - 6, 12, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = '#a8743c';
    ctx.fillRect(ghost.x - 26, ghost.y - 22, 52, 44);
  }
  ctx.restore();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = kind === 'campfire' ? 'Place campfire — click to build (B cancels)' : 'Place wall — click to build (B cancels)';
  ctx.fillText(label, CONFIG.canvasW / 2, 160);
  ctx.textAlign = 'left';
}
