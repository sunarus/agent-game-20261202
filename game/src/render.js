// Zeronom's Snow Dash — all canvas drawing. No game logic lives here.
// The scene is a snowy night forest with Japanese winter-illumination lights.
import { CONFIG, COLORS, DIFFICULTY } from './config.js';

const { width, height, groundY } = CONFIG;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarShape(ctx, cx, cy, rOuter, rInner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, groundY);

  // Twinkling stars.
  for (const s of state.skyStars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.timeMs * 0.002 + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Pale moon with a soft halo and two small craters.
  const mx = 820;
  const my = 92;
  const halo = ctx.createRadialGradient(mx, my, 20, mx, my, 90);
  halo.addColorStop(0, COLORS.moonHalo);
  halo.addColorStop(1, 'rgba(245, 239, 221, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 90, my - 90, 180, 180);
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(mx, my, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 180, 150, 0.5)';
  ctx.beginPath();
  ctx.arc(mx - 14, my - 8, 7, 0, Math.PI * 2);
  ctx.arc(mx + 12, my + 14, 5, 0, Math.PI * 2);
  ctx.fill();
}

// Warm fairy-light strings (Japanese winter illumination style) along the top.
function drawLights(ctx, state) {
  const bulbs = ['#ffd76a', '#bfe6ff', '#ffd76a', '#ff9d9d', '#bfe6ff'];
  for (let row = 0; row < 2; row++) {
    const yBase = row === 0 ? 18 : 46;
    const sag = row === 0 ? 14 : 20;
    ctx.strokeStyle = 'rgba(20, 30, 55, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    ctx.quadraticCurveTo(width / 2, yBase + sag * 2, width, yBase);
    ctx.stroke();
    for (let i = 0; i < 27; i++) {
      const x = (i / 26) * width;
      const t = i / 26;
      // Bulbs follow the same sag as the wire's quadratic curve.
      const yy = yBase + sag * Math.sin(Math.PI * t);
      const twinkle = 0.65 + 0.35 * Math.sin(state.timeMs * 0.003 + i * 1.7 + row * 2);
      const color = bulbs[(i + row) % bulbs.length];
      ctx.globalAlpha = 0.25 * twinkle;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, yy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(x, yy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPine(ctx, x, baseY, h, color, snowColor) {
  const w = h * 0.42;
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - 3, baseY - h * 0.12, 6, h * 0.12);
  ctx.fillStyle = color;
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const ty = baseY - (h * (i + 1)) / tiers;
    const tw = (w * (tiers - i)) / tiers;
    const th = (h / tiers) * 1.25;
    ctx.beginPath();
    ctx.moveTo(x, ty - th);
    ctx.lineTo(x + tw / 2, ty);
    ctx.lineTo(x - tw / 2, ty);
    ctx.closePath();
    ctx.fill();
    // Snow cap on each tier.
    ctx.fillStyle = snowColor;
    ctx.beginPath();
    ctx.moveTo(x, ty - th);
    ctx.lineTo(x + tw * 0.22, ty - th * 0.45);
    ctx.lineTo(x - tw * 0.22, ty - th * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
  }
}

function drawTreeLayer(ctx, layer, distance, factor, color) {
  const offset = (distance * factor) % layer.span;
  for (const tree of layer.trees) {
    let sx = tree.x - offset;
    if (sx < -120) sx += layer.span;
    if (sx > width + 60) sx -= layer.span;
    drawPine(ctx, sx, groundY + 2, tree.h, color, COLORS.pineSnow);
  }
}

// Small Christmas ornaments decorating the snowy footer strip.
// Purely decorative: they scroll with the world like the snow drifts and
// never interact with the player, obstacles, or HUD.
const ORNAMENT_SPACING = 150;
const ORNAMENT_COUNT = 7;
const ORNAMENT_COLORS = ['#c0392b', '#d4a017', '#2e7d32'];

function drawMiniCandyCane(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY - 8);
  ctx.scale(0.55, 0.55);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.candyWhite;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, -8);
  ctx.arc(0, -8, 9, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = COLORS.candyRed;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, -8);
  ctx.arc(0, -8, 9, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawGiftBox(ctx, x, baseY, index) {
  const body = index % 2 === 0 ? '#c0392b' : '#2e7d32';
  ctx.fillStyle = body;
  ctx.fillRect(x - 9, baseY - 14, 18, 14);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 2, baseY - 14, 4, 14);
  ctx.fillRect(x - 9, baseY - 8, 18, 3);
  // Bow: two small loops on top.
  ctx.beginPath();
  ctx.arc(x - 4, baseY - 15, 3, 0, Math.PI * 2);
  ctx.arc(x + 4, baseY - 15, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBauble(ctx, x, baseY, index) {
  const color = ORNAMENT_COLORS[index % ORNAMENT_COLORS.length];
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(x - 2, baseY - 19, 4, 4);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, baseY - 8, 8, 0, Math.PI * 2);
  ctx.fill();
  // Tiny highlight.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(x - 3, baseY - 11, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawHolly(ctx, x, baseY) {
  ctx.fillStyle = '#2e7d32';
  ctx.save();
  ctx.translate(x - 5, baseY - 7);
  ctx.rotate(-0.6);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x + 5, baseY - 7);
  ctx.rotate(0.6);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Three red berries.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(x - 3, baseY - 4, 2.6, 0, Math.PI * 2);
  ctx.arc(x + 3, baseY - 4, 2.6, 0, Math.PI * 2);
  ctx.arc(x, baseY - 8, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawGroundOrnaments(ctx, state) {
  const span = 960;
  const offset = state.distance % span;
  for (let i = 0; i < ORNAMENT_COUNT; i++) {
    const x = (((i * ORNAMENT_SPACING - offset) % span) + span) % span - 60;
    // Small deterministic y-offset per slot so the row is not perfectly even.
    const baseY = groundY + 100 + ((i * 13) % 7);
    const type = i % 4;
    if (type === 0) drawMiniCandyCane(ctx, x, baseY);
    else if (type === 1) drawGiftBox(ctx, x, baseY, i);
    else if (type === 2) drawBauble(ctx, x, baseY, i);
    else drawHolly(ctx, x, baseY);
  }
}

function drawGround(ctx, state) {
  const grad = ctx.createLinearGradient(0, groundY, 0, height);
  grad.addColorStop(0, COLORS.snow);
  grad.addColorStop(1, COLORS.snowDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(0, groundY, width, 4);
  // Soft snow drifts scrolling with the world, wrapped so they always cover it.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  const span = 960;
  const offset = state.distance % span;
  for (let i = 0; i < 5; i++) {
    const dx = (((i * 220 - offset) % span) + span) % span - 120;
    ctx.beginPath();
    ctx.ellipse(dx, groundY + 78, 130, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Christmas ornaments sitting on the snow along the bottom edge.
  drawGroundOrnaments(ctx, state);
}

function drawLog(ctx, o) {
  const y = groundY - o.h;
  ctx.fillStyle = COLORS.log;
  roundRect(ctx, o.x, y, o.w, o.h, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.logDark;
  ctx.beginPath();
  ctx.arc(o.x + 8, y + o.h / 2, 9, 0, Math.PI * 2);
  ctx.arc(o.x + o.w - 8, y + o.h / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(o.x + 8, y + o.h / 2, 4, 0, Math.PI * 2);
  ctx.arc(o.x + o.w - 8, y + o.h / 2, 4, 0, Math.PI * 2);
  ctx.stroke();
  // Snow on top.
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, o.x + 2, y - 2, o.w - 4, 8, 4);
  ctx.fill();
}

function drawRock(ctx, o) {
  const y = groundY - o.h;
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.moveTo(o.x + 4, groundY);
  ctx.lineTo(o.x + 10, y + 10);
  ctx.lineTo(o.x + o.w / 2, y);
  ctx.lineTo(o.x + o.w - 10, y + 12);
  ctx.lineTo(o.x + o.w - 4, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.moveTo(o.x + 10, y + 10);
  ctx.lineTo(o.x + o.w / 2, y);
  ctx.lineTo(o.x + o.w / 2, groundY);
  ctx.lineTo(o.x + 4, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2 - 12, y + 6);
  ctx.lineTo(o.x + o.w / 2, y - 2);
  ctx.lineTo(o.x + o.w / 2 + 12, y + 6);
  ctx.lineTo(o.x + o.w / 2 + 6, y + 10);
  ctx.lineTo(o.x + o.w / 2 - 6, y + 10);
  ctx.closePath();
  ctx.fill();
}

function drawSnowman(ctx, o) {
  const cx = o.x + o.w / 2;
  const baseY = groundY;
  // Body: three stacked snowballs.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, baseY - 18, 20, 0, Math.PI * 2);
  ctx.arc(cx, baseY - 48, 15, 0, Math.PI * 2);
  ctx.arc(cx, baseY - 70, 11, 0, Math.PI * 2);
  ctx.fill();
  // Coal eyes and carrot nose.
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(cx - 4, baseY - 72, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + 4, baseY - 72, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e07830';
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 68);
  ctx.lineTo(cx + 12, baseY - 65);
  ctx.lineTo(cx, baseY - 64);
  ctx.closePath();
  ctx.fill();
  // Red scarf.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(cx - 12, baseY - 60, 24, 6);
  ctx.fillRect(cx + 6, baseY - 54, 5, 14);
  // Stick arms.
  ctx.strokeStyle = '#5d3c22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 14, baseY - 48);
  ctx.lineTo(cx - 28, baseY - 62);
  ctx.moveTo(cx + 14, baseY - 48);
  ctx.lineTo(cx + 28, baseY - 60);
  ctx.stroke();
}

function drawObstacle(ctx, o) {
  if (o.type === 'log') drawLog(ctx, o);
  else if (o.type === 'rock') drawRock(ctx, o);
  else drawSnowman(ctx, o);
}

function drawCollectible(ctx, c, timeMs) {
  const bob = Math.sin(timeMs * 0.004 + c.x * 0.05) * 4;
  const y = c.y + bob;
  if (c.kind === 'star') {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(c.x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = COLORS.gold;
    drawStarShape(ctx, c.x, y, 16, 7, 5);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Candy cane: striped hook.
    ctx.save();
    ctx.translate(c.x, y);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLORS.candyWhite;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -8);
    ctx.arc(0, -8, 9, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = COLORS.candyRed;
    ctx.lineWidth = 7;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -8);
    ctx.arc(0, -8, 9, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }
}

// Zeronom: a kid in a purple-and-white outfit with a red Santa hat.
function drawPlayer(ctx, player, timeMs) {
  const feetY = player.y;
  const cx = player.x;
  const invuln = timeMs < player.invulnUntil;
  if (invuln && Math.floor(timeMs / 100) % 2 === 0) {
    return; // blink while invulnerable
  }
  const running = player.onGround;
  const legSwing = running ? Math.sin(player.runPhase * 6) * 7 : 0;

  ctx.save();
  // Legs.
  ctx.fillStyle = '#3d2b63';
  if (running) {
    ctx.fillRect(cx - 9, feetY - 16, 7, 16 + legSwing * 0.3);
    ctx.fillRect(cx + 2, feetY - 16, 7, 16 - legSwing * 0.3);
  } else {
    // Jump pose: legs tucked.
    ctx.fillRect(cx - 10, feetY - 12, 7, 12);
    ctx.fillRect(cx + 3, feetY - 14, 7, 12);
  }
  // Body: purple coat with white trim.
  ctx.fillStyle = '#7b5cd6';
  roundRect(ctx, cx - 15, feetY - 42, 30, 28, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 15, feetY - 18, 30, 5);
  // Scarf, fluttering behind.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(cx - 15, feetY - 42, 30, 6);
  ctx.beginPath();
  ctx.moveTo(cx - 14, feetY - 38);
  ctx.lineTo(cx - 26 - Math.sin(timeMs * 0.01) * 3, feetY - 30);
  ctx.lineTo(cx - 14, feetY - 30);
  ctx.closePath();
  ctx.fill();
  // Arms swinging.
  ctx.strokeStyle = '#7b5cd6';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const armSwing = running ? Math.sin(player.runPhase * 6) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - 12, feetY - 36);
  ctx.lineTo(cx - 20, feetY - 24 + armSwing);
  ctx.moveTo(cx + 12, feetY - 36);
  ctx.lineTo(cx + 20, feetY - 24 - armSwing);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(cx, feetY - 50, 12, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(cx + 5, feetY - 51, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Santa hat: red triangle, white brim and pom-pom.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(cx - 12, feetY - 58);
  ctx.lineTo(cx + 12, feetY - 58);
  ctx.lineTo(cx + 4, feetY - 74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 13, feetY - 61, 26, 5);
  ctx.beginPath();
  ctx.arc(cx + 4, feetY - 74, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255, 255, 255, 0.25)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 12, 12, 120, 40, 10);
  ctx.fill();
  for (let i = 0; i < CONFIG.lives; i++) {
    drawHeart(ctx, 34 + i * 34, 32, 22, i < state.lives);
  }
  // Score, left column below the hearts (soft shadow so it stays readable
  // over the lights).
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(6, 12, 28, 0.8)';
  ctx.shadowBlur = 6;
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('SKOR', 16, 76);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(state.score), 16, 104);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('BEST ' + state.best, 16, 126);
  // Current level, same style as the BEST line.
  ctx.fillText(DIFFICULTY[state.difficulty].label, 16, 148);
  // Distance, top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(Math.floor(state.distance / 50) + ' m', width - 16, 38);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
  if (state.muted) {
    ctx.font = '14px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('MUTED (M)', width - 96, 60);
  }
}

// Floating "+10" / "+25" score popups at reward pickups: rise and fade out
// over 900 ms. Purely visual; position and timing come only from the popup
// itself and state.timeMs (deterministic, no randomness).
function drawPopups(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  ctx.shadowColor = 'rgba(6, 12, 28, 0.9)';
  ctx.shadowBlur = 5;
  for (const p of state.popups) {
    const age = state.timeMs - p.born;
    const t = Math.min(age / 900, 1);
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = p.color === 'red' ? '#ff5252' : COLORS.gold;
    ctx.fillText(p.text, p.x, p.y - t * 36);
  }
  ctx.restore();
}

function drawSnow(ctx, state) {
  ctx.fillStyle = '#ffffff';
  for (const f of state.snowflakes) {
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Level-selection boxes on the title screen. Exported so main.js can
// hit-test clicks against the same rects that are drawn here.
export const LEVEL_BOXES = [
  { x: 160, y: 490, w: 200, h: 44 },
  { x: 380, y: 490, w: 200, h: 44 },
  { x: 600, y: 490, w: 200, h: 44 },
];
const LEVEL_ORDER = ['easy', 'medium', 'hard'];

function drawLevelBoxes(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText('Choose your level:', width / 2, 478);
  LEVEL_ORDER.forEach((key, i) => {
    const b = LEVEL_BOXES[i];
    const preset = DIFFICULTY[key];
    const selected = state.difficulty === key;
    ctx.fillStyle = selected ? 'rgba(255, 217, 77, 0.28)' : 'rgba(10, 20, 44, 0.55)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? COLORS.gold : 'rgba(255, 255, 255, 0.35)';
    ctx.stroke();
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = selected ? COLORS.gold : 'rgba(255, 255, 255, 0.85)';
    ctx.fillText((i + 1) + '  ' + preset.label, b.x + b.w / 2, b.y + 29);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(preset.blurb, b.x + b.w / 2, b.y + b.h + 18);
  });
  ctx.textAlign = 'left';
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 28, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText("ZERONOM'S", width / 2, 190);
  ctx.fillText('SNOW DASH', width / 2, 245);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px sans-serif';
  ctx.fillText('Dash through the snowy night forest!', width / 2, 292);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press Enter to start', width / 2, 345);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillText('Space / Click / Tap: jump  (press again mid-air for a double jump)', width / 2, 392);
  ctx.fillText('Gold stars +10  ·  Candy canes +25  ·  3 lives — dodge logs, rocks and snowmen', width / 2, 418);
  ctx.fillText('M: sound on / off', width / 2, 444);
  drawLevelBoxes(ctx, state);
  if (state.best > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText('Best score: ' + state.best, width / 2, 580);
  }
  ctx.textAlign = 'left';
}

function drawGameOverScreen(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 28, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('GAME OVER', width / 2, 270);
  ctx.fillStyle = COLORS.text;
  ctx.font = '26px sans-serif';
  ctx.fillText('Score: ' + state.score, width / 2, 335);
  ctx.fillText('Level: ' + DIFFICULTY[state.difficulty].label, width / 2, 375);
  ctx.fillText('Best: ' + state.best, width / 2, 415);
  ctx.fillText('Distance: ' + Math.floor(state.distance / 50) + ' m', width / 2, 455);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('Press R to run again', width / 2, 515);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawLights(ctx, state);
  drawTreeLayer(ctx, state.treesFar, state.distance, 0.3, COLORS.pineFar);
  drawTreeLayer(ctx, state.treesNear, state.distance, 0.6, COLORS.pineNear);
  drawGround(ctx, state);
  for (const o of state.obstacles) drawObstacle(ctx, o);
  for (const c of state.collectibles) {
    if (!c.taken) drawCollectible(ctx, c, state.timeMs);
  }
  drawPlayer(ctx, state.player, state.timeMs);
  drawPopups(ctx, state);
  drawSnow(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  if (state.screen === 'gameover') drawGameOverScreen(ctx, state);
}
