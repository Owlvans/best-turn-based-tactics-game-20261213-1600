// Movement: Dijkstra over terrain costs. You may pass through allies,
// never through foes, and you cannot stop on an occupied tile.
import { terrainAt, neighbours, manhattan, inBounds } from './map.js';
import { unitAt } from './units.js';

export function reachableTiles(state, unit) {
  const dist = new Map();
  const prev = new Map();
  const key = (x, y) => x + ',' + y;
  dist.set(key(unit.x, unit.y), 0);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > dist.get(key(x, y))) continue;
    for (const [nx, ny] of neighbours(x, y)) {
      const terrain = terrainAt(nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(state.units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const next = cost + terrain.moveCost;
      if (next > unit.mov) continue;
      if (next < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), next);
        prev.set(key(nx, ny), [x, y]);
        queue.push([next, nx, ny]);
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of dist) {
    const [x, y] = k.split(',').map(Number);
    if (unitAt(state.units, x, y) && !(x === unit.x && y === unit.y)) continue;
    tiles.push({ x, y, cost });
  }
  return { tiles, prev };
}

export function pathTo(reach, unit, tx, ty) {
  const path = [[tx, ty]];
  let cur = [tx, ty];
  while (!(cur[0] === unit.x && cur[1] === unit.y)) {
    cur = reach.prev.get(cur[0] + ',' + cur[1]);
    if (!cur) return [[unit.x, unit.y]];
    path.unshift(cur);
  }
  return path;
}

// Every tile a unit could strike from where it stands (its range band),
// plus, for the overlay, every tile it could strike after moving.
export function attackTilesFrom(unit, x, y) {
  const [min, max] = unit.range;
  const out = [];
  for (let ty = y - max; ty <= y + max; ty++) {
    for (let tx = x - max; tx <= x + max; tx++) {
      if (!inBounds(tx, ty)) continue;
      const d = manhattan(x, y, tx, ty);
      if (d >= min && d <= max) out.push({ x: tx, y: ty });
    }
  }
  return out;
}

export function threatTiles(state, unit, reachTiles) {
  const seen = new Set();
  const out = [];
  for (const spot of reachTiles) {
    for (const t of attackTilesFrom(unit, spot.x, spot.y)) {
      const k = t.x + ',' + t.y;
      if (!seen.has(k)) { seen.add(k); out.push(t); }
    }
  }
  return out;
}
