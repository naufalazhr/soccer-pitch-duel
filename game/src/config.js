export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;

const MARGIN_X = 64;
const MARGIN_Y = 44;

export const PITCH = {
  x: MARGIN_X,
  y: MARGIN_Y,
  width: FIELD.width - MARGIN_X * 2,
  height: FIELD.height - MARGIN_Y * 2,
  marginX: MARGIN_X,
  marginY: MARGIN_Y,
  goalHeight: 160,
};

export const BALL = {
  radius: 10,
  friction: 1.35,
  dribble: 170,
  maxSpeed: 900,
};

export const PLAYER = {
  radius: 16,
  speed: 220,
  sprintSpeed: 300,
  accel: 1900,
  aiSpeed: 185,
};

export const SHOT = {
  min: 420,
  max: 900,
  range: 34,
  charge: 0.9,
};

export const MATCH_SECONDS = 90;

export const TEAMS = {
  home: {
    name: 'NORTHPORT',
    shirt: '#1c4fd8',
    trim: '#0b1e4a',
    numbers: [1, 9, 4, 5, 8],
    dir: 1,
  },
  away: {
    name: 'RIVERSIDE',
    shirt: '#d8293b',
    trim: '#4a0b12',
    numbers: [1, 10, 3, 6, 7],
    dir: -1,
  },
};

export const COLORS = {
  grass: '#2f8f4e',
  grassDark: '#257a40',
  line: '#e8f3ea',
  ui: '#f5f8ff',
  uiMuted: '#aab6d4',
  panel: '#10182c',
  ball: '#f8f8f2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
