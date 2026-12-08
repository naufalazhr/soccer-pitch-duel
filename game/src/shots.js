// The scenes behind ?shot=start|play|end. Each one resets the world, then plays the real rules
// forward with a small autopilot, so a frame is a believable moment and the same call always
// produces the same frame. The pilot chases the ball, dribbles toward the away goal and shoots
// from inside the box; for full time it scores twice, then plays the ball back to concede one.
import { MATCH_SECONDS, PITCH, SHOT, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const HUMAN = 1;
const AWAY_GOAL = { x: PITCH.x + PITCH.width, y: PITCH.y + PITCH.height / 2 };
const SHOOT_X = AWAY_GOAL.x - 120;
const CENTRE_Y = AWAY_GOAL.y;
const IDLE = { up: false, down: false, left: false, right: false, sprint: false, shootHeld: false, shootClicked: false, passClicked: false, mouse: { x: AWAY_GOAL.x, y: CENTRE_Y } };
const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

function seek(state, goalX, central) {
  const player = state.players[HUMAN];
  const ball = state.ball;
  const gx = goalX - ball.x;
  const gy = CENTRE_Y - ball.y;
  const reach = Math.hypot(gx, gy) || 1;
  const dirx = gx / reach;
  const diry = gy / reach;
  const toBall = Math.hypot(ball.x - player.x, ball.y - player.y);
  const rx = player.x - ball.x;
  const ry = player.y - ball.y;
  const side = Math.sign(rx * diry - ry * dirx) || 1;
  const along = rx * dirx + ry * diry;
  const behind = { x: ball.x - dirx * 24, y: ball.y - diry * 24 };
  let target;
  if (toBall > 60) target = { x: ball.x, y: ball.y };
  else if (along > -4) target = { x: behind.x - diry * side * 34, y: behind.y + dirx * side * 34 };
  else target = behind;
  if (central && ball.x > PITCH.x + PITCH.width * 0.55) target.y += (CENTRE_Y - target.y) * 0.25;
  return { x: clamp(target.x, PITCH.x + 14, PITCH.x + PITCH.width - 14), y: clamp(target.y, PITCH.y + 14, PITCH.y + PITCH.height - 14), toBall };
}

function makePilot(state) {
  let hold = 0;
  return function pilot(phase) {
    const player = state.players[HUMAN];
    const ball = state.ball;
    if (phase === 'idle') return { ...IDLE, mouse: { x: AWAY_GOAL.x, y: CENTRE_Y } };
    const concede = phase === 'concede';
    const target = seek(state, concede ? PITCH.x : AWAY_GOAL.x, !concede);
    const canKick = target.toBall < SHOT.range + player.r + ball.r - 8;
    const keeper = state.players.find((p) => p.team === (concede ? 'home' : 'away') && p.role === 'gk');
    const side = keeper.y < CENTRE_Y ? 1 : -1;
    const mouse = concede
      ? { x: PITCH.x - 30, y: CENTRE_Y + side * PITCH.goalHeight * 0.42 }
      : { x: AWAY_GOAL.x + 20, y: CENTRE_Y + side * PITCH.goalHeight * 0.25 };
    let shootHeld = false;
    let shootClicked = false;
    if (canKick) {
      const inRange = concede || player.x > SHOOT_X;
      const urgent = !concede && ball.x < PITCH.x + PITCH.width * 0.28;
      if (inRange || urgent) {
        hold = Math.min(SHOT.charge, hold + STEP);
        shootHeld = true;
        if (hold >= SHOT.charge * (concede ? 0.4 : urgent && !inRange ? 0.25 : 0.6)) { shootClicked = true; hold = 0; }
      }
    }
    if (!shootHeld) hold = Math.max(0, hold - STEP * 2);
    return {
      up: target.y < player.y - 4, down: target.y > player.y + 4,
      left: target.x < player.x - 4, right: target.x > player.x + 4,
      sprint: concede ? target.toBall > 60 : target.toBall > 130, shootHeld, shootClicked, passClicked: false, mouse,
    };
  };
}

const AWAY_BOX_LEFT = PITCH.x + PITCH.width - PITCH.width * 0.135;
const AWAY_BOX_TOP = CENTRE_Y - PITCH.goalHeight;
const AWAY_BOX_BOTTOM = CENTRE_Y + PITCH.goalHeight;

function inAwayBox(state) {
  const ball = state.ball;
  return ball.x > AWAY_BOX_LEFT + 46
    && ball.x < PITCH.x + PITCH.width - 40
    && ball.y > AWAY_BOX_TOP
    && ball.y < AWAY_BOX_BOTTOM;
}

function driveAt(state, aimX, central) {
  const player = state.players[HUMAN];
  const target = seek(state, aimX, central);
  return {
    up: target.y < player.y - 4, down: target.y > player.y + 4,
    left: target.x < player.x - 4, right: target.x > player.x + 4,
    sprint: target.toBall > 130, shootHeld: false, shootClicked: false, passClicked: false,
    mouse: { x: aimX, y: CENTRE_Y },
  };
}

function stageStart(world) {
  for (let i = 0; i < 90; i += 1) world.step(STEP, IDLE);
  return { screen: SCREEN_TITLE, message: null };
}

function stagePlay(world) {
  const state = world.state;
  const maxSteps = Math.round(45 / STEP);
  for (let i = 0; i < maxSteps && !state.over && !inAwayBox(state); i += 1) {
    world.step(STEP, driveAt(state, AWAY_GOAL.x, true));
  }
  const holdSteps = Math.max(1, Math.round(0.3 * SHOT.charge / STEP));
  for (let i = 0; i < holdSteps && !state.over; i += 1) {
    world.step(STEP, { ...IDLE, shootHeld: true, mouse: { x: AWAY_GOAL.x, y: CENTRE_Y } });
  }
  state.charge = 0.55;
  return { screen: SCREEN_PLAY, message: null };
}

function stageGoal(world) {
  const state = world.state;
  const pilot = makePilot(state);
  const maxSteps = Math.round((MATCH_SECONDS + 10) / STEP);
  let message = null;
  for (let i = 0; i < maxSteps && !state.over; i += 1) {
    world.step(STEP, pilot('attack'));
    const goal = state.events.find((event) => event.type === 'goal');
    if (goal) {
      message = { text: 'GOAL!', team: goal.team, t: goal.t, type: 'goal' };
      break;
    }
  }
  return { screen: SCREEN_PLAY, message };
}

function stageEnd(world) {
  const state = world.state;
  const pilot = makePilot(state);
  let phase = 'attack';
  for (let i = 0; i < (MATCH_SECONDS + 10) / STEP && !state.over; i += 1) {
    if (phase === 'attack' && state.score.home >= 2) phase = state.score.away >= 1 ? 'idle' : 'concede';
    else if (phase === 'concede' && state.score.away >= 1) phase = 'idle';
    world.step(STEP, pilot(phase));
  }
  return { screen: SCREEN_OVER, message: null };
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  delete state.charge;
  if (name === 'play') return stagePlay(world);
  if (name === 'goal') return stageGoal(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
