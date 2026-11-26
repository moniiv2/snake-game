export const GRID_SIZE = 20;

export const SPEED_MODES = {
  chill: {
    id: 'chill',
    label: 'Chill',
    baseMs: 165,
    minMs: 100,
    stepMs: 1.0,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    baseMs: 132,
    minMs: 88,
    stepMs: 1.5,
  },
  hyper: {
    id: 'hyper',
    label: 'Hyper',
    baseMs: 82,
    minMs: 62,
    stepMs: 2.0,
  },
};

export const WALL_MODES = {
  walls: {
    id: 'walls',
    label: 'Solid Walls',
    shortLabel: 'Walls',
  },
  wrap: {
    id: 'wrap',
    label: 'Portal Wrap',
    shortLabel: 'Portal',
  },
};

export const DIRECTIONS = {
  UP: { x: 0, y: -1, name: 'UP' },
  DOWN: { x: 0, y: 1, name: 'DOWN' },
  LEFT: { x: -1, y: 0, name: 'LEFT' },
  RIGHT: { x: 1, y: 0, name: 'RIGHT' },
};

export const COMBO_WINDOW_MS = 3800;
export const BONUS_SPAWN_EVERY = 5; // Every 5 regular foods eaten
export const BONUS_LIFETIME_MS = 7500;
export const STORAGE_KEYS = {
  HIGH_SCORES: 'serpent_high_scores_v1',
  SETTINGS: 'serpent_settings_v1',
};
