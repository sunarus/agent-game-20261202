// Zeronom's Snow Dash — game loop, state machine and collisions.
// Runs from a file:// URL; ES modules only, no network, no fetched files.
import { CONFIG, DIFFICULTY, CLUSTER_SPACING } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import {
  mulberry32,
  createPlayer,
  tryJump,
  updatePlayer,
  createObstacle,
  createCollectible,
  createSnowflakes,
  updateSnowflakes,
  createTreeLayer,
  createSkyStars,
  nextGap,
} from './entities.js';
import { drawScene, LEVEL_BOXES } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();

const state = {
  screen: 'title', // 'title' | 'playing' | 'gameover'
  score: 0,
  bonus: 0,
  best: 0,
  distance: 0,
  // Difficulty: 'easy' | 'medium' | 'hard'. Medium is the default highlight
  // on the title screen. The only thing a level changes is the trap count:
  // obstacles spawn in clusters of state.trapCount (Easy 1, Medium 2, Hard 3).
  difficulty: 'medium',
  trapCount: 2,
  speed: CONFIG.startSpeed,
  lives: CONFIG.lives,
  player: createPlayer(),
  obstacles: [],
  collectibles: [],
  popups: [],
  snowflakes: [],
  treesFar: null,
  treesNear: null,
  skyStars: [],
  spawnIn: 600,
  timeMs: 0,
  rng: mulberry32(CONFIG.seed),
  muted: false,
};

function loadBest() {
  try {
    const raw = window.localStorage.getItem('zeronom-snow-dash-best');
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (e) {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('zeronom-snow-dash-best', String(state.best));
  } catch (e) {
    // file:// or private mode: best score just lives in memory this session.
  }
}

function initScenery() {
  const rng = mulberry32(CONFIG.seed + 7);
  state.snowflakes = createSnowflakes(rng, CONFIG.snowflakeCount, CONFIG.width, CONFIG.height);
  state.treesFar = createTreeLayer(rng, 12, 110, 150, 220);
  state.treesNear = createTreeLayer(rng, 10, 130, 90, 150);
  state.skyStars = createSkyStars(rng, 60, CONFIG.width, CONFIG.height);
}

function resetRun() {
  state.screen = 'playing';
  state.score = 0;
  state.bonus = 0;
  state.distance = 0;
  state.speed = CONFIG.startSpeed;
  state.lives = CONFIG.lives;
  // The chosen level's trap count (from config, never hard-coded here).
  // Speed, lives, invulnerability and gap are the same on every level.
  state.trapCount = DIFFICULTY[state.difficulty].traps;
  state.player = createPlayer();
  state.obstacles = [];
  state.collectibles = [];
  state.popups = [];
  state.spawnIn = 600;
  state.rng = mulberry32(CONFIG.seed);
}

function startGame() {
  sfx.ensure();
  if (state.screen !== 'playing') resetRun();
}

// Difficulty selection on the title screen. The highlight IS the difficulty:
// state.difficulty always holds the highlighted level, so Enter/Space start
// it and resetRun applies its preset.
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

function moveHighlight(delta) {
  const idx = DIFFICULTY_ORDER.indexOf(state.difficulty);
  const next = (idx + delta + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length;
  state.difficulty = DIFFICULTY_ORDER[next];
}

function startLevel(key) {
  state.difficulty = key;
  startGame();
}

// 1 / 2 / 3 start a level immediately; Left/Right move the highlight.
// (Enter/Space to start the highlighted level are already handled by Input.)
function onLevelKeyDown(event) {
  if (state.screen !== 'title' || event.repeat) return;
  if (event.code === 'Digit1') {
    event.preventDefault();
    startLevel('easy');
  } else if (event.code === 'Digit2') {
    event.preventDefault();
    startLevel('medium');
  } else if (event.code === 'Digit3') {
    event.preventDefault();
    startLevel('hard');
  } else if (event.code === 'ArrowLeft') {
    event.preventDefault();
    moveHighlight(-1);
  } else if (event.code === 'ArrowRight') {
    event.preventDefault();
    moveHighlight(1);
  }
}

// Clicking/tapping a level box on the title screen starts that level.
// Capture phase on window: it must run before the Input canvas handler,
// which would otherwise start the game with the previously highlighted level.
function onLevelPointerDown(event) {
  if (state.screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
  const y = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
  for (let i = 0; i < LEVEL_BOXES.length; i++) {
    const b = LEVEL_BOXES[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      event.stopPropagation();
      event.preventDefault();
      startLevel(DIFFICULTY_ORDER[i]);
      return;
    }
  }
  // Clicks outside the boxes fall through to Input, which starts the game
  // with the highlighted level.
}

function gameOver() {
  state.screen = 'gameover';
  if (state.score > state.best) {
    state.best = state.score;
    saveBest();
  }
  sfx.gameOver();
}

function spawnPattern() {
  const rng = state.rng;
  const x = CONFIG.width + 80;
  const roll = rng();
  if (roll < 0.5) {
    // A cluster of state.trapCount obstacles (Easy 1, Medium 2, Hard 3),
    // spaced CLUSTER_SPACING apart behind the first. Each rolls its own
    // type. The spawn odds and gap are unchanged, so rewards are unaffected
    // and the trap count is exactly 1x / 2x / 3x.
    for (let i = 0; i < state.trapCount; i++) {
      state.obstacles.push(createObstacle(rng, x + i * CLUSTER_SPACING));
    }
  } else if (roll < 0.75) {
    // A row of three stars at single-jump height.
    for (let i = 0; i < 3; i++) {
      state.collectibles.push(createCollectible('star', x + i * 48, CONFIG.groundY - 115));
    }
  } else if (roll < 0.9) {
    // One candy cane, high up: needs the double jump.
    state.collectibles.push(createCollectible('candy', x, CONFIG.groundY - 205));
  } else {
    // One star, easy pickup.
    state.collectibles.push(createCollectible('star', x, CONFIG.groundY - 115));
  }
  state.spawnIn = nextGap(rng, state.speed);
}

function playerBox() {
  const p = state.player;
  return { left: p.x - 15, right: p.x + 15, top: p.y - 52, bottom: p.y };
}

function checkCollisions() {
  const p = state.player;
  const box = playerBox();
  const now = state.timeMs;
  for (const o of state.obstacles) {
    if (o.hit) continue;
    const overlap =
      box.right > o.x + 4 &&
      box.left < o.x + o.w - 4 &&
      box.bottom > CONFIG.groundY - o.h + 4 &&
      box.top < CONFIG.groundY;
    if (overlap) {
      o.hit = true;
      if (now >= p.invulnUntil) {
        state.lives -= 1;
        p.invulnUntil = now + CONFIG.invulnMs;
        sfx.hit();
        // Trap hit costs points as well as a life: -20, shown as a red popup.
        state.bonus -= 20;
        state.popups.push({
          x: p.x,
          y: p.y - 40,
          text: '-20',
          born: state.timeMs,
          color: 'red',
        });
        if (state.lives <= 0) {
          gameOver();
          return;
        }
      }
    }
  }
  for (const c of state.collectibles) {
    if (c.taken) continue;
    const dx = Math.abs(c.x - p.x);
    const dy = Math.abs(c.y - (p.y - 26));
    if (dx < 32 && dy < 40) {
      c.taken = true;
      // Floating "+10" / "+25" popup at the pickup spot (visual only).
      state.popups.push({
        x: c.x,
        y: c.y,
        text: c.kind === 'star' ? '+10' : '+25',
        born: state.timeMs,
      });
      if (c.kind === 'star') {
        state.bonus += CONFIG.starPoints;
        sfx.star();
      } else {
        state.bonus += CONFIG.candyPoints;
        sfx.candy();
      }
    }
  }
}

function updatePlaying(dt) {
  state.speed = Math.min(
    CONFIG.maxSpeed,
    CONFIG.startSpeed + state.distance * CONFIG.speedRamp,
  );
  state.distance += state.speed * dt;
  // Score comes ONLY from rewards (star +10, candy +25, trap -20) — it
  // never grows with distance on its own. Distance is shown separately.
  state.score = Math.max(0, state.bonus);

  updatePlayer(state.player, dt);

  state.spawnIn -= state.speed * dt;
  if (state.spawnIn <= 0) spawnPattern();

  for (const o of state.obstacles) o.x -= state.speed * dt;
  for (const c of state.collectibles) c.x -= state.speed * dt;
  state.obstacles = state.obstacles.filter((o) => o.x + o.w > -120 && !o.hit);
  state.collectibles = state.collectibles.filter((c) => c.x > -80 && !c.taken);
  state.popups = state.popups.filter((p) => state.timeMs - p.born <= 900);

  checkCollisions();
}

function update(dt) {
  state.timeMs += dt * 16.667;
  updateSnowflakes(state.snowflakes, dt, CONFIG.width, CONFIG.height, state.timeMs);
  if (state.screen === 'playing') {
    updatePlaying(dt);
  } else if (state.screen === 'title') {
    // Attract mode: the forest drifts slowly behind the title.
    state.distance += 1.2 * dt;
    state.player.runPhase += dt * 0.35;
  }
}

let lastTimestamp = 0;
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTimestamp) / 16.667 || 1, 3);
  lastTimestamp = timestamp;
  update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(loop);
}

const input = new Input(canvas, {
  onJump() {
    sfx.ensure();
    if (state.screen === 'title') {
      startGame();
      return;
    }
    if (state.screen === 'gameover') {
      startGame();
      return;
    }
    if (tryJump(state.player)) sfx.jump();
  },
  onStart() {
    sfx.ensure();
    if (state.screen !== 'playing') startGame();
  },
  onRestart() {
    if (state.screen === 'gameover') {
      sfx.ensure();
      startGame();
    }
  },
  onMute() {
    state.muted = !state.muted;
    sfx.muted = state.muted;
  },
});

// Level selection listeners (title screen only). 1/2/3 and the arrows are
// keys Input ignores, so there is no conflict with its handlers.
window.addEventListener('keydown', onLevelKeyDown);
window.addEventListener('pointerdown', onLevelPointerDown, true);

state.best = loadBest();
initScenery();
requestAnimationFrame(loop);
