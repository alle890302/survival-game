// Emberfall — seeded random numbers.
// One tiny deterministic RNG (mulberry32) so every ?shot= screenshot and
// every selftest run sees exactly the same world.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Range helper: rngRange(rng, min, max) -> [min, max).
export function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

// Integer range helper: rngInt(rng, min, max) -> min..max inclusive.
export function rngInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

// Pick one element of an array.
export function rngPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Deterministic 2D hash -> [0,1) for ground texture variation.
export function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
