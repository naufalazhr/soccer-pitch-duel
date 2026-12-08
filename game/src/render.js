// All drawing for the match: flat vector shapes, system sans-serif, no images. The canvas is
// drawn in 1280x720 logical coordinates; main.js owns the DPR transform and the CSS letterbox.
import { COLORS, FIELD, FONT, PITCH, SHOT, TEAMS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;
const CX = PITCH.x + PITCH.width / 2;
const CY = PITCH.y + PITCH.height / 2;
const HUMAN = 1;
const GOAL_HALF = PITCH.goalHeight / 2;
const GOAL_DEPTH = 30;
const PEN_W = PITCH.width * 0.135;
const PEN_H = PITCH.goalHeight * 2;
const SIX_W = 58;
const SIX_H = PITCH.goalHeight * 1.15;
const AMBER = '#f2b544';

function label(ctx, value, x, y, size, color, align = 'center', weight = '400') { ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y); }
function fillRect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function box(ctx, x, y, w, h) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.stroke(); }
function disc(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function ring(ctx, x, y, r, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
function oval(ctx, x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
function segment(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function panel(ctx, x, y, w, h, r, fill, stroke, width = 2) { roundRect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); } }
function triangle(ctx, a, b, c, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath(); ctx.fill(); }
function wedge(ctx, x, y, angle, r, color) { ctx.save(); ctx.translate(x + Math.cos(angle) * r, y + Math.sin(angle) * r); ctx.rotate(angle); triangle(ctx, [0, -4], [7, 0], [0, 4], color); ctx.restore(); }
function tint(hex, amount) { const n = Number.parseInt(hex.slice(1), 16); const mix = (c) => Math.round(c + (255 - c) * amount); return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`; }
function pentagon(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 5; i += 1) { const a = -Math.PI / 2 + (i * TAU) / 5; const px = x + Math.cos(a) * r; const py = y + Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); ctx.fill(); }
function ballGlyph(ctx, x, y, r) { disc(ctx, x, y, r, COLORS.ball); ring(ctx, x, y, r, '#c9cfd8', 1.5); ctx.fillStyle = '#2b2f38'; pentagon(ctx, x, y, r * 0.42); for (let i = 0; i < 5; i += 1) { const a = -Math.PI / 2 + (i * TAU) / 5; pentagon(ctx, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.17); } }

function hoarding(ctx, x, y, w, h, angle) {
  fillRect(ctx, x, y, w, h, '#07120c');
  ctx.save();
  ctx.strokeStyle = 'rgba(245,248,255,0.14)';
  ctx.lineWidth = 1;
  box(ctx, x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('PITCH', 0, -9);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('DUEL', 0, 9);
  ctx.restore();
}

function drawStands(ctx) {
  const terrace = '#0a1510';
  const left = PITCH.x;
  const top = PITCH.y;
  const right = PITCH.x + PITCH.width;
  const bottom = PITCH.y + PITCH.height;
  fillRect(ctx, 0, 0, FIELD.width, top, terrace);
  fillRect(ctx, 0, bottom, FIELD.width, FIELD.height - bottom, terrace);
  fillRect(ctx, 0, top, left, PITCH.height, terrace);
  fillRect(ctx, right, top, FIELD.width - right, PITCH.height, terrace);
  const crowd = [TEAMS.home.shirt, TEAMS.away.shirt, COLORS.line];
  const dot = (x, y, i) => disc(ctx, x, y, 2.4, crowd[i % crowd.length]);
  const gap = 26;
  for (let x = 14; x < FIELD.width; x += gap) {
    const i = Math.round(x / gap);
    dot(x, top - 27, i);
    dot(x, top - 13, i + 1);
    dot(x, bottom + 13, i + 1);
    dot(x, bottom + 27, i);
  }
  for (let y = top + 14; y < bottom; y += gap) {
    const i = Math.round(y / gap);
    dot(left - 27, y, i);
    dot(left - 13, y, i + 1);
    dot(right + 13, y, i + 1);
    dot(right + 27, y, i);
  }
  const hx = 6;
  const hw = 26;
  const hy = CY - GOAL_HALF;
  const hh = PITCH.goalHeight;
  hoarding(ctx, hx, hy, hw, hh, -Math.PI / 2);
  hoarding(ctx, FIELD.width - hx - hw, hy, hw, hh, Math.PI / 2);
}

let pointerDownSince = 0;
let pointerWasDown = false;

function shotCharge(world, state, ui) {
  const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
  if (world && typeof world.charge === 'number') return clamp01(world.charge);
  if (state && typeof state.charge === 'number') return clamp01(state.charge);
  if (ui && typeof ui.charge === 'number') return clamp01(ui.charge);
  const down = !!(ui && ui.pointer && ui.pointer.down);
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  if (down && !pointerWasDown) pointerDownSince = now;
  pointerWasDown = down;
  if (!down) return 0;
  return Math.min(1, (now - pointerDownSince) / 1000 / SHOT.charge);
}

function drawPowerArc(ctx, player, charge) {
  if (!player || charge <= 0.02) return;
  const r = player.r + 13;
  const start = -Math.PI * 0.82;
  const end = -Math.PI * 0.18;
  const color = charge > 0.85 ? '#ff5a3b' : charge > 0.5 ? '#ffd23b' : '#9cffb0';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(6,12,8,0.55)';
  ctx.beginPath();
  ctx.arc(player.x, player.y, r, start, end);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, r, start, start + (end - start) * charge);
  ctx.stroke();
  const tip = start + (end - start) * charge;
  disc(ctx, player.x + Math.cos(tip) * r, player.y + Math.sin(tip) * r, 3.2, color);
  ctx.restore();
}

function drawIdent(ctx) {
  ctx.save();
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(245,248,255,0.34)';
  ctx.fillText('PITCH DUEL — ARCADE SOCCER', FIELD.width - 18, FIELD.height - 14);
  ctx.restore();
}

function drawPitch(ctx) {
  fillRect(ctx, 0, 0, FIELD.width, FIELD.height, '#0d3320');
  const band = PITCH.width / 12;
  for (let i = 0; i < 12; i += 1) fillRect(ctx, PITCH.x + i * band, PITCH.y, band + 1, PITCH.height, i % 2 ? COLORS.grassDark : COLORS.grass);
  const vignette = ctx.createRadialGradient(CX, CY, PITCH.height * 0.2, CX, CY, PITCH.width * 0.62);
  vignette.addColorStop(0, 'rgba(255,255,255,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.strokeStyle = COLORS.line;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  box(ctx, PITCH.x + 1.5, PITCH.y + 1.5, PITCH.width - 3, PITCH.height - 3);
  segment(ctx, CX, PITCH.y, CX, PITCH.y + PITCH.height);
  ring(ctx, CX, CY, 70, COLORS.line, 3);
  disc(ctx, CX, CY, 5, COLORS.line);
  box(ctx, PITCH.x, CY - PEN_H / 2, PEN_W, PEN_H);
  box(ctx, PITCH.x + PITCH.width - PEN_W, CY - PEN_H / 2, PEN_W, PEN_H);
  box(ctx, PITCH.x, CY - SIX_H / 2, SIX_W, SIX_H);
  box(ctx, PITCH.x + PITCH.width - SIX_W, CY - SIX_H / 2, SIX_W, SIX_H);
  disc(ctx, PITCH.x + PEN_W * 0.62, CY, 4, COLORS.line);
  disc(ctx, PITCH.x + PITCH.width - PEN_W * 0.62, CY, 4, COLORS.line);
  const corners = [[PITCH.x, PITCH.y, 0, Math.PI / 2], [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2, Math.PI], [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI, Math.PI * 1.5], [PITCH.x, PITCH.y + PITCH.height, Math.PI * 1.5, TAU]];
  for (const [x, y, a0, a1] of corners) { ctx.beginPath(); ctx.arc(x, y, 16, a0, a1); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  const flags = [[PITCH.x + 5, PITCH.y + 8, 1], [PITCH.x + PITCH.width - 5, PITCH.y + 8, -1], [PITCH.x + 5, PITCH.y + PITCH.height - 8, 1], [PITCH.x + PITCH.width - 5, PITCH.y + PITCH.height - 8, -1]];
  for (const [x, y, dir] of flags) {
    ctx.strokeStyle = COLORS.line;
    segment(ctx, x, y, x, y - 20);
    triangle(ctx, [x, y - 20], [x + dir * 12, y - 16], [x, y - 12], AMBER);
  }
}

function drawGoals(ctx) {
  const boxes = [[PITCH.x - GOAL_DEPTH, CY - GOAL_HALF], [PITCH.x + PITCH.width, CY - GOAL_HALF]];
  ctx.save();
  ctx.strokeStyle = COLORS.line;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  for (const [x0, y0] of boxes) {
    const x1 = x0 + GOAL_DEPTH;
    const y1 = y0 + PITCH.goalHeight;
    for (let x = x0; x <= x1; x += 7) segment(ctx, x, y0, x, y1);
    for (let y = y0; y <= y1; y += 7) segment(ctx, x0, y, x1, y);
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5;
  for (const [x0, y0] of boxes) box(ctx, x0, y0, GOAL_DEPTH, PITCH.goalHeight);
  ctx.restore();
}

function drawPlayers(ctx, state) {
  const ball = state.ball;
  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    oval(ctx, p.x + 2, p.y + p.r * 0.8, p.r * 0.95, p.r * 0.45, 'rgba(0,0,0,0.25)');
  }
  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    const info = TEAMS[p.team];
    const keeper = p.role === 'gk';
    if (keeper) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      segment(ctx, p.team === 'home' ? PITCH.x : PITCH.x + PITCH.width, p.y - 24, p.team === 'home' ? PITCH.x : PITCH.x + PITCH.width, p.y + 24);
    }
    if (i === HUMAN) ring(ctx, p.x, p.y, p.r + 6, '#ffe14d', 3);
    disc(ctx, p.x, p.y, p.r, keeper ? tint(info.shirt, 0.32) : info.shirt);
    ring(ctx, p.x, p.y, p.r, info.trim, 3);
    fillRect(ctx, p.x - p.r * 0.52, p.y + p.r * 0.42, p.r * 1.04, 4, 'rgba(255,255,255,0.9)');
    wedge(ctx, p.x, p.y, Math.atan2(ball.y - p.y, ball.x - p.x), p.r + 2, keeper ? '#ffffff' : info.trim);
    label(ctx, String(p.number), p.x, p.y - 1, 13, '#ffffff', 'center', '700');
    if (i === HUMAN) triangle(ctx, [p.x, p.y + p.r + 13], [p.x - 6, p.y + p.r + 5], [p.x + 6, p.y + p.r + 5], '#ffe14d');
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  oval(ctx, b.x + 3, b.y + 4, b.r * 1.15, b.r * 0.6, 'rgba(0,0,0,0.28)');
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 160) {
    const nx = b.vx / speed;
    const ny = b.vy / speed;
    for (let i = 1; i <= 5; i += 1) {
      const t = i / 6;
      ctx.globalAlpha = 0.25 * (1 - t);
      disc(ctx, b.x - nx * b.r * 3.2 * t, b.y - ny * b.r * 3.2 * t, b.r * (1 - t * 0.5), COLORS.ball);
    }
    ctx.globalAlpha = 1;
  }
  ballGlyph(ctx, b.x, b.y, b.r);
}

function drawHud(ctx, state) {
  const w = 470;
  const h = 72;
  const x = (FIELD.width - w) / 2;
  const y = 8;
  panel(ctx, x, y, w, h, 14, 'rgba(16,24,44,0.9)', 'rgba(245,248,255,0.16)', 2);
  panel(ctx, x + 14, y + 14, 44, 44, 10, TEAMS.home.shirt, null);
  panel(ctx, x + w - 58, y + 14, 44, 44, 10, TEAMS.away.shirt, null);
  label(ctx, String(state.score.home), x + 36, y + 36, 22, '#ffffff', 'center', '700');
  label(ctx, String(state.score.away), x + w - 36, y + 36, 22, '#ffffff', 'center', '700');
  label(ctx, `${TEAMS.home.name}  ${state.score.home} - ${state.score.away}  ${TEAMS.away.name}`, x + w / 2, y + 25, 22, COLORS.ui, 'center', '700');
  const total = Math.max(0, Math.ceil(state.timeLeft));
  const clock = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  const urgent = state.timeLeft <= 10;
  label(ctx, clock, x + w / 2, y + 52, 18, urgent ? AMBER : COLORS.uiMuted, 'center', '600');
  if (urgent) {
    ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.t * 9));
    disc(ctx, x + w / 2 - 42, y + 52, 5, '#ff3b3b');
    ctx.globalAlpha = 1;
  }
}

function drawFlash(ctx, state, message) {
  let flash = message && typeof message.t === 'number' ? message : null;
  if (!flash) {
    for (let i = state.events.length - 1; i >= 0; i -= 1) {
      const e = state.events[i];
      if (e.type === 'goal' || e.type === 'save' || e.type === 'shot') {
        flash = { text: e.type === 'goal' ? 'GOAL!' : e.type === 'save' ? 'SAVE!' : 'SHOT!', team: e.team, t: e.t, type: e.type };
        break;
      }
    }
  }
  if (!flash) return;
  const type = flash.type || (flash.text === 'GOAL!' ? 'goal' : flash.text === 'SAVE!' ? 'save' : 'shot');
  const age = state.t - flash.t;
  const life = type === 'goal' ? 2 : 1.2;
  if (age < 0 || age > life) return;
  const color = flash.team && TEAMS[flash.team] ? TEAMS[flash.team].shirt : COLORS.ui;
  const fade = Math.max(0, 1 - age / life);
  const cy = PITCH.y + 74;
  ctx.save();
  if (type === 'goal') {
    ctx.globalAlpha = fade * 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const spin = state.t * 1.5;
    for (let i = 0; i < 16; i += 1) {
      const a = spin + (i * TAU) / 16;
      const r0 = 74 + (i % 2) * 10;
      const r1 = 122 + (i % 3) * 16;
      segment(ctx, CX + Math.cos(a) * r0, cy + Math.sin(a) * r0, CX + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }
  }
  ctx.globalAlpha = fade;
  ctx.font = `800 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(6,12,8,0.75)';
  ctx.strokeText(flash.text, CX, cy);
  ctx.fillStyle = color;
  ctx.fillText(flash.text, CX, cy);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  fillRect(ctx, 0, 0, FIELD.width, FIELD.height, 'rgba(6,12,8,0.74)');
  ballGlyph(ctx, CX, 148, 34);
  label(ctx, 'PITCH DUEL', CX, 240, 96, COLORS.ui, 'center', '800');
  label(ctx, 'A top-down arcade soccer match — 90 seconds, five a side', CX, 304, 20, COLORS.uiMuted, 'center', '500');
  const badge = (x, team) => {
    panel(ctx, x - 62, 344, 124, 124, 18, TEAMS[team].shirt, TEAMS[team].trim, 5);
    panel(ctx, x - 22, 352, 44, 12, 5, 'rgba(255,255,255,0.92)', null);
    label(ctx, '1 2 3 4 5', x, 446, 14, 'rgba(255,255,255,0.85)', 'center', '700');
    label(ctx, TEAMS[team].name, x, 500, 17, COLORS.ui, 'center', '700');
  };
  badge(478, 'home');
  badge(802, 'away');
  label(ctx, 'VS', CX, 406, 22, COLORS.uiMuted, 'center', '800');
  label(ctx, 'WASD / arrows move · mouse aims · hold click to power a shot · SPACE pass · SHIFT sprint', CX, 574, 17, COLORS.ui, 'center', '500');
  ctx.globalAlpha = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin((state.t || 0) * 4));
  label(ctx, 'Press SPACE to kick off', CX, 638, 24, '#ffe14d', 'center', '800');
  ctx.restore();
}

function drawFullTime(ctx, state) {
  ctx.save();
  fillRect(ctx, 0, 0, FIELD.width, FIELD.height, 'rgba(4,10,8,0.74)');
  const w = 640;
  const h = 300;
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2;
  panel(ctx, x, y, w, h, 24, COLORS.panel, 'rgba(245,248,255,0.18)', 2);
  label(ctx, 'FULL TIME', CX, y + 66, 56, COLORS.ui, 'center', '800');
  label(ctx, `${TEAMS.home.name}  ${state.score.home} - ${state.score.away}  ${TEAMS.away.name}`, CX, y + 150, 28, COLORS.uiMuted, 'center', '600');
  label(ctx, state.winner ? `${TEAMS[state.winner].name} WINS` : 'HONOURS EVEN', CX, y + 202, 30, state.winner ? tint(TEAMS[state.winner].shirt, 0.35) : AMBER, 'center', '800');
  label(ctx, 'Press R for a rematch', CX, y + 262, 22, '#ffe14d', 'center', '700');
  ctx.restore();
}

export function draw(ctx, world, ui = {}) {
  const state = world && world.state ? world.state : world;
  const screen = ui.screen || SCREEN_PLAY;
  const charge = shotCharge(world, state, ui);
  ctx.save();
  drawPitch(ctx);
  drawStands(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, state);
  drawPowerArc(ctx, state.players && state.players[HUMAN], charge);
  drawBall(ctx, state);
  ctx.restore();
  if (screen === SCREEN_TITLE) { drawTitle(ctx, state); drawIdent(ctx); return; }
  if (screen === SCREEN_OVER) { drawFullTime(ctx, state); drawIdent(ctx); return; }
  if (ui.pointer && ui.pointer.inside) {
    ring(ctx, ui.pointer.x, ui.pointer.y, 7, 'rgba(255,225,77,0.8)', 1.5);
    ctx.strokeStyle = 'rgba(255,225,77,0.8)';
    segment(ctx, ui.pointer.x - 12, ui.pointer.y, ui.pointer.x + 12, ui.pointer.y);
    segment(ctx, ui.pointer.x, ui.pointer.y - 12, ui.pointer.x, ui.pointer.y + 12);
  }
  drawHud(ctx, state);
  drawFlash(ctx, state, ui.message);
  drawIdent(ctx);
}
