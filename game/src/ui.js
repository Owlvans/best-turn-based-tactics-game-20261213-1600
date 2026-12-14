// Side panel: unit card, combat forecast, turn order and the battle log.
import { CLASSES } from './config.js';
import { terrainAt } from './map.js';
import { turnOrder, aliveUnits } from './units.js';
import { drawPortrait } from './render.js';

const $ = id => document.getElementById(id);

export function renderTurnOrder(state, selected) {
  const wrap = $('turn-order');
  wrap.innerHTML = '';
  for (const unit of turnOrder(state.units)) {
    const chip = document.createElement('div');
    chip.className = 'order-chip ' + unit.side +
      (unit.acted ? ' done' : '') +
      ((selected && selected.id === unit.id) || (state.activeEnemy?.id === unit.id) ? ' active' : '');
    chip.title = `${unit.name} — ${CLASSES[unit.cls].label}, ${unit.hp}/${unit.maxHp} HP`;
    chip.innerHTML = `<span>${CLASSES[unit.cls].icon}</span><small>${unit.name.split(' ').pop()}</small>`;
    wrap.appendChild(chip);
  }
}

export function renderHeader(state) {
  $('turn-label').textContent = 'TURN ' + state.turn;
  const phase = $('phase-label');
  phase.textContent = state.over ? 'BATTLE OVER'
    : state.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE';
  phase.className = state.phase === 'enemy' && !state.over ? 'enemy' : '';
  const foes = aliveUnits(state.units, 'enemy').length;
  const heroes = aliveUnits(state.units, 'player').length;
  $('objective-label').textContent = state.over
    ? (foes === 0 ? 'The ford is yours' : 'The company has fallen')
    : `Defeat all foes · ${foes} left · ${heroes} heroes standing`;
  $('end-turn-btn').disabled = state.phase !== 'player' || state.over || state.busy;
}

export function renderUnitCard(state, unit, handlers) {
  drawPortrait($('portrait'), unit);
  const abilityRow = $('ability-row');
  abilityRow.innerHTML = '';
  if (!unit) {
    $('unit-name').textContent = '—';
    $('unit-class').textContent = 'Select a unit';
    return;
  }
  const cls = CLASSES[unit.cls];
  $('unit-side').textContent = unit.side === 'player' ? 'YOUR UNIT' : 'ASHEN FOE';
  $('unit-name').textContent = unit.name;
  $('unit-class').textContent = cls.label + (cls.boss ? ' · boss' : '') +
    (unit.acted ? ' · has acted' : '');
  $('unit-hp').textContent = `${unit.hp}/${unit.maxHp}`;
  const bar = $('unit-hp-bar');
  bar.style.width = (unit.hp / unit.maxHp * 100) + '%';
  bar.style.background = unit.hp / unit.maxHp > .35
    ? 'linear-gradient(90deg,#57b84a,#9fe870)' : 'linear-gradient(90deg,#d97b2f,#ffb347)';
  $('stat-atk').textContent = unit.atk;
  $('stat-def').textContent = unit.def;
  $('stat-mov').textContent = unit.mov;
  $('stat-rng').textContent = unit.range[0] === unit.range[1]
    ? unit.range[0] : `${unit.range[0]}–${unit.range[1]}`;
  $('stat-crit').textContent = unit.crit + '%';
  const terrain = terrainAt(unit.x, unit.y);
  $('unit-terrain').textContent = `⛰ ${terrain.name} — ${terrain.blurb}`;

  if (unit.side === 'player' && cls.ability) {
    const ab = cls.ability;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ability-btn' + (state.armedAbility === ab.id ? ' armed' : '');
    const passive = ab.cooldown === 0;
    btn.disabled = passive || unit.acted || unit.cooldown > 0 || state.phase !== 'player' || state.busy;
    btn.innerHTML = `<b>${passive ? '◆' : '✦'} ${ab.name}</b>` +
      (unit.cooldown > 0 ? ` · ready in ${unit.cooldown}` : passive ? ' · passive' : ' · ready') +
      `<small>${ab.text}</small>`;
    if (!passive) btn.addEventListener('click', () => handlers.onAbility(ab.id));
    abilityRow.appendChild(btn);
  }
  $('wait-btn').disabled = !(unit.side === 'player' && !unit.acted && state.phase === 'player' && !state.busy);
  $('undo-btn').disabled = !(state.undo && unit.side === 'player' && !state.busy);
}

export function renderForecast(state, attacker, defender, f) {
  const body = $('forecast-body');
  if (!attacker || !defender || !f) {
    body.innerHTML = 'Hover or tap a foe in <b style="color:#ff8a84">red range</b> to preview damage, hit chance and the counterattack.';
    return;
  }
  const counter = f.counter
    ? `<div><b>${f.counter.damage}</b><span>counter · ${f.counter.hit}% hit</span></div>`
    : `<div><b>—</b><span>no counter</span></div>`;
  body.innerHTML =
    `<div class="forecast-vs"><span>${CLASSES[attacker.cls].icon} ${attacker.name}</span>` +
    `<span class="vs">VS</span><span>${defender.name} ${CLASSES[defender.cls].icon}</span></div>` +
    `<div class="forecast-grid">` +
    `<div><b>${f.damage}${f.lethal ? ' ☠' : ''}</b><span>damage${f.lethal ? ' · lethal!' : ''}</span></div>` +
    `<div><b>${f.hit}%</b><span>hit chance</span></div>` +
    `<div><b>${f.crit}%</b><span>crit → ${f.critDamage} dmg</span></div>` +
    counter +
    `</div>` +
    (f.notes.length ? `<p class="forecast-note">${f.notes.join(' · ')}</p>` : '');
}

export function renderLog(state) {
  const log = $('battle-log');
  log.innerHTML = '';
  for (const entry of state.log.slice(0, 4)) {
    const li = document.createElement('li');
    li.textContent = entry;
    log.appendChild(li);
  }
}

export function renderEnd(state) {
  const overlay = $('end-overlay');
  if (!state.over) { overlay.hidden = true; return; }
  overlay.hidden = false;
  const won = aliveUnits(state.units, 'enemy').length === 0;
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-title').style.color = won ? '#ffdf8e' : '#ff8a84';
  const heroesLeft = aliveUnits(state.units, 'player').length;
  $('end-text').textContent = won
    ? `The Ashen Company breaks and flees the ford — won in ${state.turn} turns with ${heroesLeft} heroes standing.`
    : `The Ember Company falls on turn ${state.turn}. The ford belongs to the Ashen Company… this time.`;
  const stars = won ? (state.turn <= 6 && heroesLeft >= 4 ? 3 : state.turn <= 9 ? 2 : 1) : 0;
  $('end-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
}
