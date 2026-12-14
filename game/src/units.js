// Rosters: five heroes of the Ember Company against six of the Ashen Company.
import { CLASSES } from './config.js';

let nextId = 1;
export function makeUnit(side, cls, name, x, y) {
  const base = CLASSES[cls];
  return {
    id: nextId++, side, cls, name, x, y,
    px: x, py: y, // pixel-space position for slide animation (in tile units)
    hp: base.hp, maxHp: base.hp, atk: base.atk, def: base.def,
    mov: base.mov, range: base.range, crit: base.crit, speed: base.speed,
    acted: false, moved: false, cooldown: 0, shielded: 0, piercing: false,
    lunge: 0, lungeDx: 0, lungeDy: 0, flash: 0, dead: false, deathT: 0,
  };
}

export function startingRoster() {
  nextId = 1;
  return [
    makeUnit('player', 'knight', 'Bram', 3, 3),
    makeUnit('player', 'archer', 'Sera', 2, 1),
    makeUnit('player', 'mage', 'Ilya', 1, 4),
    makeUnit('player', 'cleric', 'Noor', 1, 2),
    makeUnit('player', 'rogue', 'Vex', 3, 5),
    makeUnit('enemy', 'captain', 'Captain Varg', 8, 3),
    makeUnit('enemy', 'brute', 'Ghor', 7, 2),
    makeUnit('enemy', 'spearman', 'Pell', 7, 4),
    makeUnit('enemy', 'crossbow', 'Rook', 9, 1),
    makeUnit('enemy', 'hexer', 'Mirela', 9, 5),
    makeUnit('enemy', 'wolf', 'Cinder', 7, 6),
  ];
}

export function classOf(unit) { return CLASSES[unit.cls]; }
export function aliveUnits(units, side) {
  return units.filter(u => !u.dead && (!side || u.side === side));
}
export function unitAt(units, x, y) {
  return units.find(u => !u.dead && u.x === x && u.y === y) || null;
}
// Initiative: fastest first; the turn-order bar reads in this order.
export function turnOrder(units) {
  return aliveUnits(units).slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
}
