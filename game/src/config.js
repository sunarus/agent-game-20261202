// Zeronom's Snow Dash — configuration.
// All distances are canvas pixels, all times are 60fps frames unless noted.
export const CONFIG = {
  width: 960,
  height: 720,
  groundY: 600,
  playerX: 180,
  playerWidth: 34,
  playerHeight: 54,
  gravity: 0.7,
  jumpVelocity: -14.5,
  doubleJumpVelocity: -13,
  startSpeed: 4.2,
  maxSpeed: 11,
  // Speed gained per pixel of distance travelled.
  speedRamp: 0.00035,
  lives: 3,
  invulnMs: 1500,
  starPoints: 10,
  candyPoints: 25,
  // Fixed seed: the same inputs give the same run.
  seed: 20261202,
  snowflakeCount: 70,
};

// Difficulty presets. The ONLY difference between levels is the number of
// traps: Easy is the game exactly as shipped before (one obstacle per
// spawn), Medium spawns obstacles in pairs, Hard in triples. Speed, lives,
// invulnerability, gap base and spawn odds are identical across all levels.
export const DIFFICULTY = {
  easy: {
    label: 'EASY',
    blurb: 'The classic run',
    traps: 1,
  },
  medium: {
    label: 'MEDIUM',
    blurb: 'Double the traps',
    traps: 2,
  },
  hard: {
    label: 'HARD',
    blurb: 'Triple the traps',
    traps: 3,
  },
};

// Obstacles in one cluster sit this far apart (px), so a cluster stays
// jumpable: one jump clears a pair, a double jump clears a triple.
export const CLUSTER_SPACING = 130;

export const COLORS = {
  skyTop: '#0b1e3a',
  skyBottom: '#274b7a',
  moon: '#f5efdd',
  moonHalo: 'rgba(245, 239, 221, 0.18)',
  snow: '#e8f1fb',
  snowDark: '#c9dcf2',
  pineFar: '#1d3a4d',
  pineNear: '#122a33',
  pineSnow: '#dfeaf7',
  log: '#7a5230',
  logDark: '#5d3c22',
  rock: '#8a94a3',
  rockDark: '#6b7482',
  gold: '#ffd94d',
  candyRed: '#d63a3a',
  candyWhite: '#ffffff',
  hudBg: 'rgba(10, 20, 44, 0.55)',
  text: '#ffffff',
  accent: '#ffd94d',
};
