// Zeronom's Snow Dash — entities and the seeded RNG.
// Nothing here draws anything; render.js owns all drawing.
import { CONFIG } from './config.js';

// Deterministic PRNG (mulberry32) so the same inputs give the same run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPlayer() {
  return {
    x: CONFIG.playerX,
    y: CONFIG.groundY, // feet position
    vy: 0,
    jumps: 0,
    onGround: true,
    invulnUntil: 0,
    runPhase: 0,
  };
}

// One jump from the ground, one more mid-air. Returns true when a jump started.
export function tryJump(player) {
  if (player.onGround) {
    player.vy = CONFIG.jumpVelocity;
    player.jumps = 1;
    player.onGround = false;
    return true;
  }
  if (player.jumps < 2) {
    player.vy = CONFIG.doubleJumpVelocity;
    player.jumps = 2;
    return true;
  }
  return false;
}

export function updatePlayer(player, dt) {
  player.vy += CONFIG.gravity * dt;
  player.y += player.vy * dt;
  if (player.y >= CONFIG.groundY) {
    player.y = CONFIG.groundY;
    player.vy = 0;
    player.jumps = 0;
    player.onGround = true;
  }
  player.runPhase += dt * 0.35;
}

export const OBSTACLE_TYPES = {
  log: { w: 64, h: 34 },
  rock: { w: 54, h: 42 },
  snowman: { w: 56, h: 86 },
};

export function createObstacle(rng, x) {
  const roll = rng();
  const type = roll < 0.4 ? 'log' : roll < 0.75 ? 'rock' : 'snowman';
  const size = OBSTACLE_TYPES[type];
  return { type, x, w: size.w, h: size.h, hit: false };
}

export function createCollectible(kind, x, y) {
  return { kind, x, y, taken: false };
}

// Fair gap between spawns: shrinks as speed rises, never below the minimum
// a jump at top speed can clear.
export function nextGap(rng, speed) {
  const base = Math.max(460, 620 - speed * 14);
  return base + rng() * 200;
}

export function createSnowflakes(rng, count, width, height) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: rng() * width,
      y: rng() * height,
      r: 1 + rng() * 2.4,
      vy: 0.5 + rng() * 1.1,
      sway: rng() * Math.PI * 2,
    });
  }
  return flakes;
}

export function updateSnowflakes(flakes, dt, width, height, timeMs) {
  for (const f of flakes) {
    f.y += f.vy * dt;
    f.x += Math.sin(timeMs * 0.001 + f.sway) * 0.35 * dt;
    if (f.y > height + 4) {
      f.y = -4;
      f.x = (f.x + 137) % width;
    }
    if (f.x < -4) f.x = width + 4;
    if (f.x > width + 4) f.x = -4;
  }
}

// A parallax layer of pine trees. x positions tile over `span` pixels.
export function createTreeLayer(rng, count, spacing, minH, maxH) {
  const trees = [];
  for (let i = 0; i < count; i++) {
    trees.push({
      x: i * spacing + rng() * 70,
      h: minH + rng() * (maxH - minH),
    });
  }
  return { trees, span: count * spacing };
}

export function createSkyStars(rng, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height * 0.45,
      r: 0.6 + rng() * 1.3,
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
}
