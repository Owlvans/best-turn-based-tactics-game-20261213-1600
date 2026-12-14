// Combat maths and the forecast the player reads before committing.
// Every modifier is named, so a miss always explains itself in the log.
import { terrainAt, manhattan } from './map.js';
import { aliveUnits } from './units.js';

export function flanked(state, attacker, defender) {
  return aliveUnits(state.units, attacker.side).some(u =>
    u.id !== attacker.id && manhattan(u.x, u.y, defender.x, defender.y) === 1);
}

export function forecast(state, attacker, defender, opts = {}) {
  const atkTerrain = terrainAt(attacker.x, attacker.y);
  const defTerrain = terrainAt(defender.x, defender.y);
  const notes = [];
  let damage = attacker.atk + atkTerrain.attack;
  if (atkTerrain.attack) notes.push(`hill +${atkTerrain.attack} ATK`);
  const piercing = opts.piercing || attacker.piercing;
  if (piercing) notes.push('piercing: ignores DEF');
  else damage -= defender.def + defTerrain.defense;
  if (defTerrain.defense && !piercing) notes.push(`${defTerrain.name} +${defTerrain.defense} DEF`);
  if (attacker.cls === 'rogue' && flanked(state, attacker, defender)) {
    damage += 5; notes.push('flanking Backstab +5');
  }
  if (defender.shielded > 0) { damage -= 4; notes.push('Shield Wall −4'); }
  damage = Math.max(1, damage);

  let hit = 92 - defTerrain.evade;
  if (defTerrain.evade) notes.push(`${defTerrain.name} +${defTerrain.evade}% evade`);
  if (piercing) hit = 100;
  hit = Math.max(35, Math.min(100, hit));

  const critDamage = Math.round(damage * 1.6);
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const canCounter = !defender.dead && defender.hp > damage &&
    dist >= defender.range[0] && dist <= defender.range[1];
  let counter = null;
  if (canCounter) {
    const cTerrain = terrainAt(defender.x, defender.y);
    const aTerrain = terrainAt(attacker.x, attacker.y);
    counter = {
      damage: Math.max(1, defender.atk + cTerrain.attack - attacker.def - aTerrain.defense),
      hit: Math.max(35, Math.min(100, 92 - aTerrain.evade)),
    };
  }
  return { damage, hit, crit: attacker.crit, critDamage, counter, notes, lethal: damage >= defender.hp };
}

// Resolve one strike. Returns a report the UI turns into floating text + log.
export function resolveStrike(state, attacker, defender, rng, opts = {}) {
  const f = forecast(state, attacker, defender, opts);
  const roll = Math.floor(rng() * 100);
  if (roll >= f.hit) {
    const why = f.notes.find(n => n.includes('evade'));
    return { hit: false, damage: 0, crit: false, forecast: f,
             reason: why ? `missed — ${why}` : 'missed' };
  }
  const crit = Math.floor(rng() * 100) < f.crit;
  const damage = crit ? f.critDamage : f.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 1;
  if (defender.hp === 0) { defender.dead = true; defender.deathT = 0.0001; }
  return { hit: true, damage, crit, forecast: f, killed: defender.dead };
}

export function healAmount() { return 12; }
