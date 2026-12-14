// Emberfall Tactics — board constants, terrain rules and unit classes.
// One clear job: the numbers every other module reads.

export const COLS = 11;
export const ROWS = 8;
export const TILE = 80;

export const TERRAIN = {
  '.': { name: 'Embergrass', moveCost: 1, evade: 0,  defense: 0, attack: 0, passable: true,  blurb: 'open ground' },
  'F': { name: 'Pine Forest', moveCost: 2, evade: 20, defense: 1, attack: 0, passable: true,  blurb: '+20% evade, +1 DEF, costs 2 to enter' },
  'H': { name: 'Watch Hill', moveCost: 2, evade: 10, defense: 1, attack: 1, passable: true,  blurb: '+1 ATK, +10% evade, costs 2 to enter' },
  '~': { name: 'Ember Ford', moveCost: 99, evade: 0, defense: 0, attack: 0, passable: false, blurb: 'deep water — impassable' },
  'B': { name: 'Stone Bridge', moveCost: 1, evade: 0, defense: 0, attack: 0, passable: true,  blurb: 'the only dry crossing' },
  'C': { name: 'Old Fort', moveCost: 1, evade: 15, defense: 2, attack: 0, passable: true, heal: 4, blurb: '+2 DEF, +15% evade, heals 4 each turn' },
};

// Each class: silhouette key, stats, weapon range band and one signature ability.
export const CLASSES = {
  knight:  { label: 'Knight',   icon: '♞', hp: 30, atk: 11, def: 6, mov: 4, range: [1, 1], crit: 5,  speed: 6,
             ability: { id: 'shieldwall', name: 'Shield Wall', cooldown: 3,
                        text: 'Adjacent allies take 4 less damage until your next turn.' } },
  archer:  { label: 'Archer',   icon: '➶', hp: 20, atk: 10, def: 3, mov: 5, range: [2, 3], crit: 15, speed: 9,
             ability: { id: 'piercing', name: 'Piercing Shot', cooldown: 3,
                        text: 'Next shot ignores DEF and cannot miss.' } },
  mage:    { label: 'Ember Mage', icon: '✦', hp: 18, atk: 13, def: 2, mov: 4, range: [1, 2], crit: 10, speed: 7,
             ability: { id: 'nova', name: 'Ember Nova', cooldown: 3,
                        text: 'Blast a tile: full damage to the target, half to neighbours.' } },
  cleric:  { label: 'Cleric',   icon: '✚', hp: 21, atk: 7,  def: 3, mov: 5, range: [1, 2], crit: 0,  speed: 8, healer: true,
             ability: { id: 'mend', name: 'Radiant Mend', cooldown: 2,
                        text: 'Heal an ally in range 2 for 12 HP instead of attacking.' } },
  rogue:   { label: 'Rogue',    icon: '♟', hp: 22, atk: 10, def: 3, mov: 6, range: [1, 1], crit: 25, speed: 11,
             ability: { id: 'backstab', name: 'Backstab', cooldown: 0,
                        text: 'Passive: +5 damage when an ally stands beside your target (flanking).' } },
  brute:   { label: 'Ash Brute', icon: '♜', hp: 32, atk: 12, def: 4, mov: 4, range: [1, 1], crit: 5,  speed: 5 },
  spearman:{ label: 'Spearman', icon: '†', hp: 24, atk: 10, def: 4, mov: 5, range: [1, 1], crit: 10, speed: 8 },
  crossbow:{ label: 'Crossbow', icon: '⌖', hp: 19, atk: 11, def: 2, mov: 4, range: [2, 3], crit: 10, speed: 7 },
  hexer:   { label: 'Hexer',    icon: '☾', hp: 18, atk: 12, def: 2, mov: 4, range: [1, 2], crit: 10, speed: 7 },
  wolf:    { label: 'Cinder Wolf', icon: '♠', hp: 20, atk: 9, def: 2, mov: 7, range: [1, 1], crit: 20, speed: 12 },
  captain: { label: 'Ash Captain', icon: '♛', hp: 38, atk: 13, def: 6, mov: 5, range: [1, 1], crit: 15, speed: 9, boss: true },
};

export const PALETTE = {
  player: '#e8b64c', playerDark: '#8a5f1d', playerCloth: '#31517d',
  enemy: '#e0524d', enemyDark: '#7c2724', enemyCloth: '#4a2b3a',
  skin: '#e8c39a', steel: '#c9d4e4', steelDark: '#7d8ca3',
};
