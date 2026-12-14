// Enemy brain: each Ashen unit scores every (tile, target) pair it can reach
// this turn — kill first, then weakest target, healers are prized, good
// terrain breaks ties — and takes the best. No target in reach: advance
// toward the nearest hero, preferring cover.
import { reachableTiles } from './pathfinding.js';
import { forecast } from './combat.js';
import { terrainAt, manhattan } from './map.js';
import { aliveUnits } from './units.js';

export function planEnemyMove(state, unit) {
  const heroes = aliveUnits(state.units, 'player');
  if (!heroes.length) return null;
  const reach = reachableTiles(state, unit);
  let best = null;

  for (const spot of reach.tiles) {
    const terrain = terrainAt(spot.x, spot.y);
    const coverScore = terrain.evade * 0.25 + terrain.defense * 2 + terrain.attack * 2;
    for (const target of heroes) {
      const d = manhattan(spot.x, spot.y, target.x, target.y);
      if (d < unit.range[0] || d > unit.range[1]) continue;
      const ghost = { ...unit, x: spot.x, y: spot.y };
      const f = forecast(state, ghost, target);
      let score = f.damage * (f.hit / 100) + coverScore - spot.cost * 0.4;
      if (f.lethal) score += 60;
      if (target.cls === 'cleric') score += 9;      // cut the healing
      if (target.cls === 'mage') score += 5;
      score += (1 - target.hp / target.maxHp) * 10; // finish the wounded
      if (f.counter) score -= f.counter.damage * 0.55;
      if (!best || score > best.score) best = { score, moveTo: spot, target, reach };
    }
  }
  if (best) return best;

  // Advance: get as close as possible to the nearest hero, on good ground.
  let advance = null;
  for (const spot of reach.tiles) {
    const nearest = Math.min(...heroes.map(h => manhattan(spot.x, spot.y, h.x, h.y)));
    const terrain = terrainAt(spot.x, spot.y);
    const score = -nearest * 6 + terrain.evade * 0.2 + terrain.defense * 2 - spot.cost * 0.3;
    if (!advance || score > advance.score) advance = { score, moveTo: spot, target: null, reach };
  }
  return advance;
}
