// The Ember Ford map: a river split by one bridge, forest flanks, two hills
// and an old fort. Terrain is the plan — hills feed archers, forest hides
// rogues, the bridge is a chokepoint the captain guards.
import { COLS, ROWS, TERRAIN } from './config.js';

const ROWS_TEXT = [
  '..F...~..F.',
  '.F..H.~.H..',
  '....F.~..F.',
  '..C...B...C',
  '.F....~.F..',
  '...H..~..H.',
  '..F...~.F..',
  '....F.~....',
];

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN['~'];
  return TERRAIN[ROWS_TEXT[y][x]];
}
export function terrainKey(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '~';
  return ROWS_TEXT[y][x];
}
export function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
export function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
export function neighbours(x, y) {
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => inBounds(a, b));
}
