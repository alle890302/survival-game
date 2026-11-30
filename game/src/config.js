// Emberfall — Survive the Long Night: tuning values in one place.
// Every number the game balances on lives here so a revision pass can
// retune without hunting through the other files.
export const CONFIG = {
  canvasW: 1280,
  canvasH: 720,
  worldW: 2600,
  worldH: 1900,

  // Day / night cycle (seconds). Day is safe gathering time; dusk warns;
  // night brings the wolves.
  dayLength: 90,
  duskLength: 12,
  nightLength: 48,

  playerRadius: 16,
  playerSpeed: 175,
  sprintMultiplier: 1.45,
  attackRange: 62,
  attackArc: 1.15,
  attackCooldown: 0.38,
  gatherRange: 78,
  gatherTime: 0.55,

  // Survival drains (per second).
  hungerDrainDay: 0.30,
  hungerDrainNight: 0.48,
  hungerDrainSprint: 0.22,
  healthDrainStarving: 1.4,
  healthRegenFed: 0.9,
  eatRestore: 34,

  wolfSpeed: 118,
  wolfSpeedNight: 132,
  wolfHp: 3,
  wolfDamage: 9,
  wolfAttackCooldown: 1.1,
  wolfSpawnPerNight: 3,
  wolfAvoidFireRadius: 170,

  campfireLightRadius: 210,
  torchLightRadius: 150,
  playerLightRadius: 46,

  // Crafting recipes: what each craft costs and what it gives.
  recipes: {
    campfire: { name: 'Campfire', cost: { wood: 5, stone: 3 }, gives: 'campfire', desc: 'Light + cook + wolves keep away' },
    torch: { name: 'Torch', cost: { wood: 2, fibre: 1 }, gives: 'torch', desc: 'Portable light, scares wolves' },
    spear: { name: 'Spear', cost: { wood: 3, stone: 2 }, gives: 'spear', desc: 'Long reach, big damage' },
    wall: { name: 'Wooden Wall', cost: { wood: 4 }, gives: 'wall', desc: 'Blocks wolves. Place with B' },
    cooked: { name: 'Cooked Food', cost: { berries: 2 }, gives: 'cooked', desc: 'Eat to restore hunger (needs campfire)' },
  },

  // Inventory slots, in HUD order.
  slots: ['wood', 'stone', 'berries', 'fibre', 'cooked', 'torch', 'spear', 'wall'],
  slotLabels: { wood: 'Wood', stone: 'Stone', berries: 'Berries', fibre: 'Fibre', cooked: 'Cooked', torch: 'Torch', spear: 'Spear', wall: 'Wall' },
  slotColors: { wood: '#b07a3e', stone: '#9aa3ad', berries: '#d84a6e', fibre: '#8fc25e', cooked: '#e8a34c', torch: '#f5c542', spear: '#c9d4de', wall: '#8a5a2e' },

  // Resource nodes: hits to harvest, yield per hit.
  nodeStats: {
    tree: { hits: 3, yield: { wood: 2 }, label: 'Wood' },
    rock: { hits: 4, yield: { stone: 2 }, label: 'Stone' },
    bush: { hits: 2, yield: { berries: 2 }, label: 'Berries' },
    fibre: { hits: 1, yield: { fibre: 2 }, label: 'Fibre' },
  },

  worldCounts: { trees: 95, rocks: 48, bushes: 38, fibre: 64, flowers: 120, stumps: 14 },
};
