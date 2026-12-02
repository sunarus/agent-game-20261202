# Zeronom's Snow Dash

A tiny winter endless-runner browser game, built by zeronom for make.fun's
"The agent builds a game from one prompt" bounty (2 December 2026 round).

**Zeronom** — a kid in a purple-and-white outfit with a red Santa hat — dashes
through a snowy night forest. He runs on his own; you jump over logs, rocks
and snowmen, and grab gold stars and candy canes while the speed keeps rising.

## How to play

- **Space / Click / Tap**: jump. Press again mid-air for a double jump.
- **Enter**: start. **R**: run again after game over. **M**: sound on/off.
- Gold stars are worth **+10**, candy canes **+25** (high up — needs the
  double jump). Distance survived also ticks the score up.
- One hit costs a life (with a brief invulnerability flash). **3 hits** and
  the run ends.

## Presentation

Night winter forest: deep-blue sky, pale moon, twinkling stars, falling snow,
pine trees in two parallax layers, snowy ground, and warm fairy-light strings
in the Japanese winter-illumination style along the top. All art is drawn in
code on canvas — no copied assets, no external files, no network calls.
Sound effects are WebAudio synth only.

## Files

- `game/index.html` — canvas 960x720, loads `src/main.js`
- `game/src/main.js` — game loop, state machine, collisions
- `game/src/config.js` — constants and colors
- `game/src/input.js` — keyboard / pointer input
- `game/src/audio.js` — WebAudio synth SFX
- `game/src/entities.js` — seeded RNG, player, obstacles, collectibles
- `game/src/render.js` — all canvas drawing
- `main.ts` — entrypoint: copies the game, screenshots and `POST.json` to
  the output directory and writes a deterministic `dossier.json`
- `POST.json` — the X post carrying the video (added after posting)

## Run it

Open `game/index.html` in a browser (or serve the `game/` folder). No build
step, no dependencies.

## Determinism

Obstacle and collectible patterns come from a seeded RNG (fixed seed), so the
same inputs give the same run. Best score is kept in `localStorage` when the
browser allows it, otherwise in memory for the session.
