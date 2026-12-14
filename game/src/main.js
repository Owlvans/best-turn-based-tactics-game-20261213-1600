// Emberfall Tactics — game state, input and the turn loop.
// Select a hero, read the blue move tiles and red attack band, preview the
// forecast, then commit. The Ashen Company answers with its own phase.
import { COLS, ROWS, TILE, CLASSES } from './config.js';
import { terrainAt, manhattan } from './map.js';
import { startingRoster, aliveUnits, unitAt } from './units.js';
import { reachableTiles, pathTo, attackTilesFrom } from './pathfinding.js';
import { forecast, resolveStrike, healAmount } from './combat.js';
import { planEnemyMove } from './ai.js';
import { drawBoard } from './render.js';
import { renderHeader, renderTurnOrder, renderUnitCard, renderForecast, renderLog, renderEnd } from './ui.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || 20261213;
let rngState = seed >>> 0;
function rng() {
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let state;
function newGame() {
  rngState = seed >>> 0;
  state = {
    units: startingRoster(), turn: 1, phase: 'player', over: false, busy: false,
    log: [], floaters: [], projectiles: [],
    selectedId: null, inspectedId: null, hover: null, cursor: { x: 3, y: 3 },
    forecastTargetId: null, armedAbility: null, undo: null, activeEnemy: null,
  };
  const bram = state.units[0];
  state.selectedId = bram.id;
  state.cursor = { x: bram.x, y: bram.y };
  log('Turn 1 — Bram leads the Ember Company to the ford.');
  log('Blue tiles: move. Red band: attack range. Hover a foe for the forecast.');
  log('Forest hides you, hills strengthen you, the bridge is a chokepoint.');
}
function log(text) { state.log.unshift(text); }
function selected() { return state.units.find(u => u.id === state.selectedId) || null; }
function inspected() {
  return state.units.find(u => u.id === state.inspectedId) || selected();
}
function forecastTarget() {
  return state.units.find(u => u.id === state.forecastTargetId && !u.dead) || null;
}
function canAct(unit) {
  return unit && unit.side === 'player' && !unit.acted && !unit.dead &&
    state.phase === 'player' && !state.busy && !state.over;
}
function inRangeBand(attacker, defender) {
  const d = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  return d >= attacker.range[0] && d <= attacker.range[1];
}

function currentView() {
  const hero = selected();
  let moveTiles = [], attackTiles = [], healTiles = [], path = null;
  if (hero && canAct(hero)) {
    if (!hero.moved && !state.armedAbility) {
      const reach = reachableTiles(state, hero);
      moveTiles = reach.tiles.filter(t => !(t.x === hero.x && t.y === hero.y));
      if (state.hover && moveTiles.some(t => t.x === state.hover.x && t.y === state.hover.y)) {
        path = pathTo(reach, hero, state.hover.x, state.hover.y);
      }
    }
    if (state.armedAbility === 'mend') {
      healTiles = attackTilesFrom({ range: [1, 2] }, hero.x, hero.y);
    } else {
      attackTiles = attackTilesFrom(hero, hero.x, hero.y);
    }
  }
  return {
    moveTiles, attackTiles, healTiles, path,
    hover: state.hover, cursor: state.cursor,
    selected: hero, activeEnemy: state.activeEnemy,
    forecastTarget: forecastTarget(), time: performance.now(),
  };
}

function refresh() {
  renderHeader(state);
  renderTurnOrder(state, selected());
  renderUnitCard(state, inspected(), { onAbility: armAbility });
  const hero = selected(), target = forecastTarget();
  if (hero && target && canAct(hero) && inRangeBand(hero, target)) {
    const f = forecast(state, hero, target, { piercing: state.armedAbility === 'piercing' });
    if (state.armedAbility === 'nova') f.notes.push('Ember Nova: neighbours of the target take half damage');
    renderForecast(state, hero, target, f);
  } else {
    renderForecast(state, null, null, null);
  }
  renderLog(state);
  renderEnd(state);
}

function floater(unit, text, color, big = false) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, t: 0, big });
}
const wait = ms => new Promise(r => setTimeout(r, ms));

async function animateMove(unit, path) {
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1], [x1, y1] = path[i];
    const start = performance.now(), dur = 115;
    await new Promise(resolve => {
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        unit.px = x0 + (x1 - x0) * t;
        unit.py = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * .12;
        t < 1 ? requestAnimationFrame(step) : resolve();
      };
      requestAnimationFrame(step);
    });
  }
  unit.px = unit.x; unit.py = unit.y;
}

async function animateStrike(attacker, defender) {
  const ranged = manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1 ||
    ['mage', 'hexer', 'cleric'].includes(attacker.cls);
  if (ranged) {
    const color = attacker.cls === 'mage' ? '#ffb347'
      : attacker.cls === 'hexer' ? '#c9a0ff'
      : attacker.side === 'player' ? '#ffdf8e' : '#ff8a84';
    const projectile = { x1: attacker.x, y1: attacker.y, x2: defender.x, y2: defender.y,
                         t: 0, color, radius: attacker.cls === 'mage' || attacker.cls === 'hexer' ? 7 : 4 };
    state.projectiles.push(projectile);
    await wait(400);
    state.projectiles = state.projectiles.filter(p => p !== projectile);
  } else {
    attacker.lungeDx = Math.sign(defender.x - attacker.x);
    attacker.lungeDy = Math.sign(defender.y - attacker.y);
    attacker.lunge = 1;
    await wait(240);
    attacker.lunge = 0;
  }
}

async function performAttack(attacker, defender, abilityId = null) {
  await animateStrike(attacker, defender);
  const report = resolveStrike(state, attacker, defender, rng,
    { piercing: abilityId === 'piercing' });
  if (report.hit) {
    report.crit ? sfx.crit() : sfx.hit();
    floater(defender, (report.crit ? 'CRIT −' : '−') + report.damage,
      report.crit ? '#ffdf8e' : '#ff8a84', report.crit);
    log(`${attacker.name} ${abilityId === 'nova' ? 'blasts' : 'hits'} ${defender.name} for ${report.damage}` +
      (report.crit ? ' — critical!' : '') +
      (report.forecast.notes.length ? ` (${report.forecast.notes.join(', ')})` : '') + '.');
    if (report.killed) { sfx.death(); log(`☠ ${defender.name} falls!`); floater(defender, '☠ DOWN', '#ffffff', true); }
  } else {
    sfx.miss();
    floater(defender, 'MISS', '#bfe3ff', true);
    log(`${attacker.name} attacks ${defender.name} and ${report.reason}.`);
  }
  if (abilityId === 'nova' && report.hit) {
    const splash = aliveUnits(state.units, defender.side).filter(u =>
      u.id !== defender.id && manhattan(u.x, u.y, defender.x, defender.y) === 1);
    for (const victim of splash) {
      const dmg = Math.max(1, Math.floor(report.damage / 2));
      victim.hp = Math.max(0, victim.hp - dmg);
      victim.flash = 1;
      floater(victim, '−' + dmg, '#ffb347');
      log(`Ember splash scorches ${victim.name} for ${dmg}.`);
      if (victim.hp === 0) { victim.dead = true; victim.deathT = .0001; log(`☠ ${victim.name} falls!`); }
    }
  }
  refresh();
  await wait(430);
  // Counterattack, if the defender still stands and can reach back.
  if (!defender.dead && !attacker.dead && inRangeBand(defender, attacker) && abilityId !== 'nova') {
    await animateStrike(defender, attacker);
    const counter = resolveStrike(state, defender, attacker, rng);
    if (counter.hit) {
      sfx.hit();
      floater(attacker, '−' + counter.damage, '#ff8a84');
      log(`${defender.name} counters ${attacker.name} for ${counter.damage}.`);
      if (counter.killed) { sfx.death(); log(`☠ ${attacker.name} falls!`); }
    } else {
      sfx.miss();
      floater(attacker, 'MISS', '#bfe3ff');
      log(`${defender.name}'s counter ${counter.reason}.`);
    }
    refresh();
    await wait(380);
  }
}

function checkEnd() {
  if (aliveUnits(state.units, 'enemy').length === 0 ||
      aliveUnits(state.units, 'player').length === 0) {
    state.over = true;
    state.phase = 'player';
    const won = aliveUnits(state.units, 'enemy').length === 0;
    won ? sfx.win() : sfx.lose();
    log(won ? 'Victory! The Ashen Company breaks and flees the ford.'
            : 'Defeat. The Ember Company has fallen.');
    refresh();
    return true;
  }
  return false;
}

function finishHeroAction(hero) {
  hero.acted = true;
  hero.piercing = false;
  state.armedAbility = null;
  state.forecastTargetId = null;
  state.undo = null;
  if (checkEnd()) return;
  const next = aliveUnits(state.units, 'player').find(u => !u.acted);
  if (next) {
    state.selectedId = next.id;
    state.inspectedId = next.id;
    state.cursor = { x: next.x, y: next.y };
    log(`${next.name}'s move — ${CLASSES[next.cls].label}, ${next.hp}/${next.maxHp} HP.`);
  } else {
    log('Every hero has acted. The Ashen Company moves…');
    refresh();
    setTimeout(() => { if (!state.over) endPlayerPhase(); }, 650);
  }
  refresh();
}

async function heroAttack(defender) {
  const hero = selected();
  if (!canAct(hero)) return;
  const abilityId = state.armedAbility;
  state.busy = true; refresh();
  await performAttack(hero, defender, abilityId);
  if (abilityId && CLASSES[hero.cls].ability) {
    hero.cooldown = CLASSES[hero.cls].ability.cooldown;
  }
  state.busy = false;
  finishHeroAction(hero);
}

async function heroHeal(ally) {
  const hero = selected();
  if (!canAct(hero)) return;
  state.busy = true; refresh();
  await animateStrike(hero, ally);
  const healed = Math.min(healAmount(), ally.maxHp - ally.hp);
  ally.hp += healed;
  sfx.heal();
  floater(ally, '+' + healed + ' HP', '#7ed957', true);
  log(`${hero.name} mends ${ally.name} for ${healed} HP (${ally.hp}/${ally.maxHp}).`);
  hero.cooldown = CLASSES[hero.cls].ability.cooldown;
  state.busy = false;
  finishHeroAction(hero);
}

function armAbility(abilityId) {
  const hero = selected();
  if (!canAct(hero)) return;
  if (abilityId === 'shieldwall') {
    const allies = aliveUnits(state.units, 'player').filter(u =>
      manhattan(u.x, u.y, hero.x, hero.y) <= 1);
    for (const ally of allies) { ally.shielded = 1; floater(ally, '🛡 −4 dmg', '#9fd8ff'); }
    hero.cooldown = CLASSES[hero.cls].ability.cooldown;
    sfx.heal();
    log(`${hero.name} raises Shield Wall — ${allies.map(a => a.name).join(', ')} take 4 less damage.`);
    finishHeroAction(hero);
    return;
  }
  state.armedAbility = state.armedAbility === abilityId ? null : abilityId;
  sfx.select();
  log(state.armedAbility
    ? `${CLASSES[hero.cls].ability.name} armed — pick a target in range.`
    : `${CLASSES[hero.cls].ability.name} lowered.`);
  refresh();
}

async function heroMoveTo(x, y) {
  const hero = selected();
  const reach = reachableTiles(state, hero);
  if (!reach.tiles.some(t => t.x === x && t.y === y)) return;
  state.undo = { unitId: hero.id, x: hero.x, y: hero.y };
  const path = pathTo(reach, hero, x, y);
  hero.x = x; hero.y = y; hero.moved = true;
  state.busy = true; refresh();
  await animateMove(hero, path);
  state.busy = false;
  state.cursor = { x, y };
  const terrain = terrainAt(x, y);
  const targets = aliveUnits(state.units, 'enemy').filter(e => inRangeBand(hero, e));
  log(`${hero.name} moves to ${terrain.name}` +
    (targets.length ? ` — ${targets.map(t => t.name).join(', ')} in range!`
                    : '. No foe in range: Wait, use an ability, or Undo.'));
  if (targets.length) state.forecastTargetId = targets[0].id;
  sfx.select();
  refresh();
}

function selectUnit(unit) {
  state.inspectedId = unit.id;
  state.cursor = { x: unit.x, y: unit.y };
  if (unit.side === 'player' && !unit.acted) {
    if (state.selectedId !== unit.id) state.armedAbility = null;
    state.selectedId = unit.id;
    state.forecastTargetId = null;
    sfx.select();
  }
  refresh();
}

async function handleTile(x, y) {
  if (state.phase !== 'player' || state.busy || state.over) return;
  state.cursor = { x, y };
  const hero = selected();
  const occupant = unitAt(state.units, x, y);
  if (hero && canAct(hero) && state.armedAbility === 'mend' &&
      occupant && occupant.side === 'player' &&
      manhattan(hero.x, hero.y, x, y) >= 1 && manhattan(hero.x, hero.y, x, y) <= 2) {
    if (occupant.hp >= occupant.maxHp) { log(`${occupant.name} is already at full HP.`); refresh(); return; }
    await heroHeal(occupant);
    return;
  }
  if (hero && canAct(hero) && occupant && occupant.side === 'enemy' && inRangeBand(hero, occupant)) {
    state.forecastTargetId = occupant.id;
    await heroAttack(occupant);
    return;
  }
  if (occupant) { selectUnit(occupant); return; }
  if (hero && canAct(hero) && !hero.moved && !state.armedAbility) {
    await heroMoveTo(x, y);
    return;
  }
  refresh();
}

function phaseStartHeals(side) {
  for (const unit of aliveUnits(state.units, side)) {
    const terrain = terrainAt(unit.x, unit.y);
    if (terrain.heal && unit.hp < unit.maxHp) {
      const healed = Math.min(terrain.heal, unit.maxHp - unit.hp);
      unit.hp += healed;
      floater(unit, '+' + healed + ' fort', '#7ed957');
      log(`${unit.name} rests in the Old Fort and recovers ${healed} HP.`);
    }
  }
}

async function endPlayerPhase() {
  if (state.over || state.phase !== 'player') return;
  state.phase = 'enemy';
  state.armedAbility = null;
  state.forecastTargetId = null;
  state.undo = null;
  state.busy = true;
  sfx.enemyTurn();
  log(`— Enemy phase, turn ${state.turn} —`);
  phaseStartHeals('enemy');
  refresh();
  await wait(650);
  for (const foe of aliveUnits(state.units, 'enemy')) {
    if (state.over) break;
    state.activeEnemy = foe;
    state.inspectedId = foe.id;
    refresh();
    await wait(340);
    const plan = planEnemyMove(state, foe);
    if (plan && (plan.moveTo.x !== foe.x || plan.moveTo.y !== foe.y)) {
      const path = pathTo(plan.reach, foe, plan.moveTo.x, plan.moveTo.y);
      foe.x = plan.moveTo.x; foe.y = plan.moveTo.y;
      await animateMove(foe, path);
    }
    if (plan && plan.target && !plan.target.dead && inRangeBand(foe, plan.target)) {
      log(`${foe.name} targets ${plan.target.name}.`);
      refresh();
      await performAttack(foe, plan.target);
    } else {
      log(`${foe.name} advances through ${terrainAt(foe.x, foe.y).name}.`);
    }
    foe.acted = true;
    refresh();
    if (checkEnd()) break;
    await wait(240);
  }
  state.activeEnemy = null;
  state.busy = false;
  if (state.over) { refresh(); return; }
  state.turn++;
  state.phase = 'player';
  for (const unit of state.units) {
    unit.acted = false; unit.moved = false; unit.shielded = 0;
    if (unit.cooldown > 0) unit.cooldown--;
  }
  phaseStartHeals('player');
  const first = aliveUnits(state.units, 'player')[0];
  if (first) {
    state.selectedId = first.id;
    state.inspectedId = first.id;
    state.cursor = { x: first.x, y: first.y };
  }
  sfx.turn();
  log(`— Turn ${state.turn}: your move. ${aliveUnits(state.units, 'enemy').length} foes remain. —`);
  refresh();
}

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * COLS);
  const y = Math.floor((event.clientY - rect.top) / rect.height * ROWS);
  return (x >= 0 && x < COLS && y >= 0 && y < ROWS) ? { x, y } : null;
}

canvas.addEventListener('mousemove', event => {
  const tile = tileFromEvent(event);
  state.hover = tile;
  if (tile) {
    const hero = selected();
    const occupant = unitAt(state.units, tile.x, tile.y);
    if (hero && canAct(hero) && occupant && occupant.side === 'enemy' && inRangeBand(hero, occupant)) {
      if (state.forecastTargetId !== occupant.id) { state.forecastTargetId = occupant.id; refresh(); }
    }
  }
});
canvas.addEventListener('mouseleave', () => { state.hover = null; });
canvas.addEventListener('click', event => {
  const tile = tileFromEvent(event);
  if (tile) handleTile(tile.x, tile.y);
});

document.getElementById('end-turn-btn').addEventListener('click', () => {
  if (state.phase === 'player' && !state.busy && !state.over) endPlayerPhase();
});
document.getElementById('wait-btn').addEventListener('click', () => {
  const hero = selected();
  if (canAct(hero)) { log(`${hero.name} waits, watching the ford.`); finishHeroAction(hero); }
});
document.getElementById('undo-btn').addEventListener('click', () => {
  const hero = selected();
  if (hero && state.undo && state.undo.unitId === hero.id && !state.busy) {
    hero.x = state.undo.x; hero.y = state.undo.y;
    hero.px = hero.x; hero.py = hero.y; hero.moved = false;
    state.undo = null;
    state.forecastTargetId = null;
    log(`${hero.name} steps back. Move undone.`);
    refresh();
  }
});
document.getElementById('again-btn').addEventListener('click', restart);
document.getElementById('sound-btn').addEventListener('click', event => {
  event.target.textContent = sfx.toggleMute() ? '♪ Muted' : '♪ Sound';
});
function restart() {
  seed += 1;
  newGame();
  refresh();
}

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'r' && state.over) { restart(); return; }
  if (key === 'm') {
    document.getElementById('sound-btn').textContent = sfx.toggleMute() ? '♪ Muted' : '♪ Sound';
    return;
  }
  if (state.busy || state.over) return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
                  arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[key]) {
    event.preventDefault();
    const [dx, dy] = moves[key];
    state.cursor = {
      x: Math.max(0, Math.min(COLS - 1, state.cursor.x + dx)),
      y: Math.max(0, Math.min(ROWS - 1, state.cursor.y + dy)),
    };
    state.hover = { ...state.cursor };
    const hero = selected();
    const occupant = unitAt(state.units, state.cursor.x, state.cursor.y);
    if (hero && occupant && occupant.side === 'enemy' && inRangeBand(hero, occupant)) {
      state.forecastTargetId = occupant.id;
    }
    refresh();
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    handleTile(state.cursor.x, state.cursor.y);
  } else if (key === 'tab') {
    event.preventDefault();
    const ready = aliveUnits(state.units, 'player').filter(u => !u.acted);
    if (ready.length) {
      const idx = ready.findIndex(u => u.id === state.selectedId);
      selectUnit(ready[(idx + 1) % ready.length]);
    }
  } else if (key === 'e') {
    if (state.phase === 'player') endPlayerPhase();
  } else if (key === 'escape') {
    state.armedAbility = null;
    state.forecastTargetId = null;
    refresh();
  }
});

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt / 320);
    if (unit.dead && unit.deathT > 0 && unit.deathT <= 1) unit.deathT += dt / 900;
    if (!state.busy) { unit.px += (unit.x - unit.px) * .2; unit.py += (unit.y - unit.py) * .2; }
  }
  for (const f of state.floaters) f.t += dt / 1500;
  state.floaters = state.floaters.filter(f => f.t < 1);
  for (const p of state.projectiles) p.t = Math.min(1, p.t + dt / 400);
  drawBoard(ctx, state, currentView());
  requestAnimationFrame(loop);
}

newGame();
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  state.inspectedId = state.selectedId;
  // Freeze scenario floaters mid-flight for the camera.
  for (const f of state.floaters) f.t = Math.min(f.t, .3);
}
refresh();
requestAnimationFrame(loop);
