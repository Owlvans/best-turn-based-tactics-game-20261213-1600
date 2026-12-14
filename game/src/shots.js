// Screenshot scenarios (?shot=cover|enemy|ability|victory): real mid-battle
// states of the same game, arranged so each frame shows a different system —
// ranges + forecast, the enemy phase resolving, an ability targeting, and
// the battle's end. No rendering tricks: the normal loop draws them.
import { aliveUnits } from './units.js';

function place(state, name, x, y, hp) {
  const u = state.units.find(v => v.name === name);
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}

export function applyShot(state, shot) {
  if (shot === 'cover') {
    state.turn = 3;
    place(state, 'Bram', 5, 3, 24);
    place(state, 'Sera', 4, 1, 20);          // on the Watch Hill: +1 ATK
    place(state, 'Ilya', 3, 4, 15);
    place(state, 'Noor', 2, 3, 21);
    place(state, 'Vex', 5, 5, 17);
    place(state, 'Captain Varg', 7, 3, 31);
    place(state, 'Ghor', 7, 2, 26);
    place(state, 'Pell', 7, 4, 24);
    place(state, 'Rook', 7, 1, 19);          // in Sera's 2–3 range band
    place(state, 'Mirela', 9, 5, 18);
    place(state, 'Cinder', 8, 6, 14);
    state.selectedId = state.units.find(u => u.name === 'Sera').id;
    state.forecastTargetId = state.units.find(u => u.name === 'Rook').id;
    state.hover = { x: 7, y: 1 };
    state.cursor = { x: 7, y: 1 };
    state.log = [
      'Turn 3 — Sera holds the Watch Hill. Rook is in her sights.',
      'Vex slipped through the pines: Cinder took 9 (flanking Backstab).',
      'Captain Varg guards the bridge. Cross it, or draw him out.',
    ];
  } else if (shot === 'enemy') {
    state.turn = 4;
    state.phase = 'enemy';
    place(state, 'Bram', 6, 3, 19);
    place(state, 'Sera', 4, 1, 14);
    place(state, 'Ilya', 4, 4, 12);
    place(state, 'Noor', 3, 3, 21);
    place(state, 'Vex', 4, 2, 17);           // in the pines: +20% evade
    const captain = place(state, 'Captain Varg', 7, 3, 27);
    place(state, 'Ghor', 7, 2, 18);
    place(state, 'Pell', 7, 5, 16);
    place(state, 'Rook', 8, 1, 11);
    place(state, 'Mirela', 8, 5, 18);
    place(state, 'Cinder', 5, 2, 9);
    state.activeEnemy = captain;
    state.selectedId = state.units.find(u => u.name === 'Bram').id;
    state.floaters = [
      { x: 6, y: 3, text: '−8', color: '#ff8a84', t: .25, big: true },
      { x: 4, y: 2, text: 'MISS — forest cover', color: '#bfe3ff', t: .3 },
    ];
    state.log = [
      'Enemy phase — Captain Varg strikes Bram on the bridge for 8.',
      'Cinder lunged at Vex and missed — Pine Forest +20% evade.',
      'Mirela is hunting Noor. Keep the cleric behind the line!',
    ];
  } else if (shot === 'ability') {
    state.turn = 5;
    place(state, 'Bram', 6, 3, 13);
    place(state, 'Sera', 5, 1, 14);
    const ilya = place(state, 'Ilya', 5, 4, 12);
    place(state, 'Noor', 4, 3, 16);
    place(state, 'Vex', 6, 5, 9);
    place(state, 'Captain Varg', 7, 3, 22);
    place(state, 'Ghor', 7, 4, 15);
    place(state, 'Pell', 8, 4, 10);
    place(state, 'Rook', 8, 1, 11);
    place(state, 'Mirela', 9, 5, 18);
    const wolf = place(state, 'Cinder', 7, 6, 0);
    wolf.dead = true; wolf.deathT = 2;
    state.selectedId = ilya.id;
    state.armedAbility = 'nova';
    state.forecastTargetId = state.units.find(u => u.name === 'Ghor').id;
    state.hover = { x: 7, y: 4 };
    state.cursor = { x: 7, y: 4 };
    state.log = [
      'Ember Nova armed — Ghor takes full damage, Varg and Pell half.',
      'Cinder is down! Five foes remain.',
      'Noor can Mend Bram for 12 if he holds the bridge.',
    ];
  } else if (shot === 'victory') {
    state.turn = 7;
    state.over = true;
    place(state, 'Bram', 7, 3, 11);
    place(state, 'Sera', 5, 1, 14);
    place(state, 'Ilya', 5, 4, 9);
    place(state, 'Noor', 5, 3, 16);
    place(state, 'Vex', 8, 4, 7);
    for (const foe of aliveUnits(state.units, 'enemy')) {
      foe.hp = 0; foe.dead = true; foe.deathT = 2;
    }
    state.selectedId = state.units.find(u => u.name === 'Bram').id;
    state.log = [
      'Captain Varg falls! The Ashen Company breaks and flees.',
      'Victory in 7 turns — all five heroes still standing.',
    ];
  }
}
