import { GRID_SIZE } from '../constants/gameConfig';

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Interpolates a coordinate on a wrapped toroidal grid of size `gridSize`.
 * Avoids streaking across the entire board when wrapping from 0 <-> gridSize - 1.
 */
export function interpolateWrappedAxis(prevVal, currVal, t, gridSize = GRID_SIZE) {
  const diff = currVal - prevVal;
  if (Math.abs(diff) <= 1) {
    return lerp(prevVal, currVal, t);
  }
  // Wrapped across boundary
  const wrappedStep = diff > 0 ? -1 : 1;
  const raw = prevVal + wrappedStep * t;
  return ((raw % gridSize) + gridSize) % gridSize;
}

export function isOppositeDirection(dirA, dirB) {
  if (!dirA || !dirB) return false;
  return dirA.x + dirB.x === 0 && dirA.y + dirB.y === 0;
}

export function getFreeCell(occupiedCells, gridSize = GRID_SIZE) {
  const occupied = new Set(occupiedCells.map((c) => `${c.x},${c.y}`));
  const free = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!occupied.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

export function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(lerp(a.r, b.r, t));
  const g = Math.round(lerp(a.g, b.g, t));
  const bl = Math.round(lerp(a.b, b.b, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function getThreeStopSnakeColor(theme, ratio) {
  const t = clamp(ratio, 0, 1);
  if (t < 0.5) {
    return lerpColor(theme.snakeHead, theme.snakeMid, t * 2);
  }
  return lerpColor(theme.snakeMid, theme.snakeTail, (t - 0.5) * 2);
}

/**
 * Generates smooth interpolated snake points in grid-space, plus break flags
 * when adjacent segments sit on opposite sides of a portal wrap boundary.
 */
export function buildInterpolatedSnake(prevSnake, currSnake, alpha, gridSize = GRID_SIZE) {
  const points = [];
  const count = currSnake.length;

  for (let i = 0; i < count; i++) {
    const curr = currSnake[i];
    const prev = prevSnake[i] ?? prevSnake[prevSnake.length - 1] ?? curr;
    const x = interpolateWrappedAxis(prev.x, curr.x, alpha, gridSize);
    const y = interpolateWrappedAxis(prev.y, curr.y, alpha, gridSize);
    points.push({ x, y });
  }

  return points;
}
