import { BALL, FIELD, MATCH_SECONDS, PITCH, PLAYER, SHOT, TEAMS } from './config.js';
import { makeRng } from './random.js';

const SEED = 0x5eed5a11;
const CELEBRATION = 2;
const MAX_EVENTS = 20;
const HUMAN_INDEX = 1;
const GK_INSET = PLAYER.radius + 2;
const TEAM_ORDER = ['home', 'away'];
const FORMATION = [
  ['gk', 0.0156, 0.5],
  ['fwd', 0.45, 0.5],
  ['def', 0.18, 0.28],
  ['def', 0.18, 0.72],
  ['mid', 0.32, 0.5],
];
const CENTRE_X = PITCH.x + PITCH.width / 2;
const CENTRE_Y = PITCH.y + PITCH.height / 2;
const GOAL_HALF = PITCH.goalHeight / 2;

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const approach = (value, target, delta) => (value < target ? Math.min(value + delta, target) : Math.max(value - delta, target));

function buildPlayers() {
  const players = [];
  for (const team of TEAM_ORDER) {
    const info = TEAMS[team];
    for (let index = 0; index < FORMATION.length; index += 1) {
      const [role, fx, fy] = FORMATION[index];
      const homeX = PITCH.x + PITCH.width * (team === 'home' ? fx : 1 - fx);
      const homeY = PITCH.y + PITCH.height * fy;
      players.push({ x: homeX, y: homeY, vx: 0, vy: 0, team, role, homeX, homeY, number: info.numbers[index], r: PLAYER.radius });
    }
  }
  return players;
}

export function createWorld() {
  let rng = makeRng(SEED);
  let celebrate = 0;
  let conceding = 'home';
  let charge = 0;
  let savedAt = -Infinity;

  const state = {
    t: 0, timeLeft: MATCH_SECONDS, score: { home: 0, away: 0 }, players: buildPlayers(),
    ball: { x: CENTRE_X, y: CENTRE_Y, vx: 0, vy: 0, r: BALL.radius, owner: null },
    over: false, winner: null, events: [], lastGoal: null, kickoffFor: 'home',
  };

  function pushEvent(type, team) {
    state.events.push({ type, team, t: state.t });
    if (state.events.length > MAX_EVENTS) state.events.shift();
  }

  function resetKickoff(team) {
    state.kickoffFor = team;
    Object.assign(state.ball, { x: CENTRE_X, y: CENTRE_Y, vx: 0, vy: 0, owner: null });
    for (const player of state.players) Object.assign(player, { x: player.homeX, y: player.homeY, vx: 0, vy: 0 });
    charge = 0;
    pushEvent('kick', team);
  }

  function reset() {
    rng = makeRng(SEED);
    Object.assign(state, { t: 0, timeLeft: MATCH_SECONDS, over: false, winner: null, lastGoal: null });
    Object.assign(state.score, { home: 0, away: 0 });
    state.events.length = 0;
    celebrate = 0; conceding = 'home'; savedAt = -Infinity;
    resetKickoff('home');
  }

  function steer(player, targetX, targetY, speed, dt) {
    const dx = targetX - player.x, dy = targetY - player.y;
    const distance = Math.hypot(dx, dy);
    const wantX = distance > 2 ? (dx / distance) * speed : 0;
    const wantY = distance > 2 ? (dy / distance) * speed : 0;
    const delta = PLAYER.accel * dt;
    player.vx = approach(player.vx, wantX, delta);
    player.vy = approach(player.vy, wantY, delta);
  }

  function integrate(player, dt) {
    player.x = clamp(player.x + player.vx * dt, PITCH.x + player.r, PITCH.x + PITCH.width - player.r);
    player.y = clamp(player.y + player.vy * dt, PITCH.y + player.r, PITCH.y + PITCH.height - player.r);
  }

  function tryShot(player, mouse, power) {
    const ball = state.ball;
    if (Math.hypot(ball.x - player.x, ball.y - player.y) > player.r + ball.r + SHOT.range) return;
    let aimX = mouse ? mouse.x - ball.x : TEAMS[player.team].dir;
    let aimY = mouse ? mouse.y - ball.y : 0;
    let length = Math.hypot(aimX, aimY);
    if (length < 1) { aimX = TEAMS[player.team].dir; aimY = 0; length = 1; }
    const speed = clamp(power, 0, SHOT.max);
    ball.x = player.x + (aimX / length) * (player.r + ball.r + 1);
    ball.y = player.y + (aimY / length) * (player.r + ball.r + 1);
    ball.vx = (aimX / length) * speed;
    ball.vy = (aimY / length) * speed;
    ball.owner = null; charge = 0;
    pushEvent('shot', player.team);
  }

  function moveHuman(dt, input) {
    const player = state.players[HUMAN_INDEX];
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const length = Math.hypot(dx, dy);
    const speed = input.sprint ? PLAYER.sprintSpeed : PLAYER.speed;
    const targetX = player.x + (length > 0 ? (dx / length) * 50 : 0);
    const targetY = player.y + (length > 0 ? (dy / length) * 50 : 0);
    steer(player, targetX, targetY, speed, dt);
    integrate(player, dt);
    charge = input.shootHeld ? Math.min(1, charge + dt / SHOT.charge) : Math.max(0, charge - dt * 1.5);
    if (input.shootClicked) tryShot(player, input.mouse, SHOT.min + (SHOT.max - SHOT.min) * charge);
    else if (input.passClicked) tryShot(player, input.mouse, SHOT.min * 0.6);
  }

  function closestField(team) {
    let best = null, bestDistance = Infinity;
    for (const player of state.players) {
      if (player.team !== team || player.role === 'gk') continue;
      const distance = (player.x - state.ball.x) ** 2 + (player.y - state.ball.y) ** 2;
      if (distance < bestDistance) { bestDistance = distance; best = player; }
    }
    return best;
  }

  function keeperAI(player, dt) {
    const home = player.team === 'home';
    const lineX = home ? PITCH.x + GK_INSET : PITCH.x + PITCH.width - GK_INSET;
    const goalX = home ? PITCH.x : PITCH.x + PITCH.width;
    const top = CENTRE_Y - GOAL_HALF + player.r, bottom = CENTRE_Y + GOAL_HALF - player.r;
    const close = Math.abs(state.ball.x - goalX) < 150
      && state.ball.y > CENTRE_Y - GOAL_HALF - 50
      && state.ball.y < CENTRE_Y + GOAL_HALF + 50;
    const targetX = close ? state.ball.x : lineX;
    const targetY = close ? state.ball.y + (rng() - 0.5) * 20 : clamp(state.ball.y, top, bottom);
    steer(player, targetX, targetY, close ? PLAYER.sprintSpeed : PLAYER.aiSpeed, dt);
    integrate(player, dt);
    player.x = home
      ? clamp(player.x, PITCH.x + player.r, lineX + 46)
      : clamp(player.x, lineX - 46, PITCH.x + PITCH.width - player.r);
  }

  function moveTeammates(dt) {
    const chaser = { home: closestField('home'), away: closestField('away') };
    for (let index = 0; index < state.players.length; index += 1) {
      if (index === HUMAN_INDEX) continue;
      const player = state.players[index];
      if (player.role === 'gk') { keeperAI(player, dt); continue; }
      if (player === chaser[player.team]) {
        steer(player, state.ball.x, state.ball.y, PLAYER.aiSpeed, dt);
      } else {
        const targetY = clamp(player.homeY + (state.ball.y - player.homeY) * 0.28, PITCH.y + player.r, PITCH.y + PITCH.height - player.r);
        steer(player, player.homeX, targetY, PLAYER.aiSpeed * 0.8, dt);
      }
      integrate(player, dt);
    }
  }

  function touchBall(player) {
    const ball = state.ball;
    const dx = ball.x - player.x, dy = ball.y - player.y;
    const distance = Math.hypot(dx, dy) || 0.0001;
    const reach = player.r + ball.r;
    if (distance >= reach) return;
    const nx = dx / distance, ny = dy / distance;
    const incoming = Math.hypot(ball.vx, ball.vy);
    ball.x = player.x + nx * reach;
    ball.y = player.y + ny * reach;
    const push = Math.max(BALL.dribble, Math.hypot(player.vx, player.vy) * 1.1, incoming * 0.35);
    ball.vx = nx * push + player.vx * 0.35;
    ball.vy = ny * push + player.vy * 0.35;
    ball.owner = player;
    if (player.role === 'gk' && incoming > 260 && state.t - savedAt > 0.5) {
      savedAt = state.t;
      pushEvent('save', player.team);
    }
  }

  function resolveBall(dt) {
    const ball = state.ball;
    const drag = Math.exp(-BALL.friction * dt);
    ball.vx *= drag; ball.vy *= drag;
    if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    for (const player of state.players) touchBall(player);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) {
      ball.vx = (ball.vx / speed) * BALL.maxSpeed;
      ball.vy = (ball.vy / speed) * BALL.maxSpeed;
    }
  }

  function goalScored() {
    const ball = state.ball;
    if (ball.y < CENTRE_Y - GOAL_HALF || ball.y > CENTRE_Y + GOAL_HALF) return null;
    if (ball.x < PITCH.x) return 'away';
    return ball.x > PITCH.x + PITCH.width ? 'home' : null;
  }

  function bounceBall() {
    const ball = state.ball;
    const left = PITCH.x + ball.r, right = PITCH.x + PITCH.width - ball.r;
    const top = PITCH.y + ball.r, bottom = PITCH.y + PITCH.height - ball.r;
    if (ball.x < left) { ball.x = left; ball.vx = Math.abs(ball.vx) * 0.55; ball.owner = null; }
    else if (ball.x > right) { ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.55; ball.owner = null; }
    if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.55; ball.owner = null; }
    else if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.55; ball.owner = null; }
    ball.x = clamp(ball.x, ball.r, FIELD.width - ball.r);
    ball.y = clamp(ball.y, ball.r, FIELD.height - ball.r);
  }

  function scoreGoal(team) {
    state.score[team] += 1;
    state.lastGoal = { team, t: state.t };
    pushEvent('goal', team);
    celebrate = CELEBRATION;
    conceding = team === 'home' ? 'away' : 'home';
    state.ball.vx = 0; state.ball.vy = 0; state.ball.owner = null;
  }

  function finish() {
    state.over = true;
    state.winner = state.score.home === state.score.away
      ? null
      : state.score.home > state.score.away ? 'home' : 'away';
    pushEvent('end', state.winner);
  }

  function step(dt, input) {
    if (state.over) return;
    state.t += dt;
    if (celebrate > 0) {
      celebrate -= dt;
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.timeLeft <= 0) finish();
      else if (celebrate <= 0) resetKickoff(conceding);
      return;
    }
    const controls = input || {};
    moveHuman(dt, controls);
    moveTeammates(dt);
    resolveBall(dt);
    const scorer = goalScored();
    if (scorer !== null) { scoreGoal(scorer); return; }
    bounceBall();
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) finish();
  }

  reset();
  return { seed: SEED, state, reset, step };
}
