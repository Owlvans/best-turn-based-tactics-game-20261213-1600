// Tiny synthesized sound: no audio files, everything is an oscillator blip.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = .12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + .02);
}
export const sfx = {
  select: () => tone(660, .07, 'triangle', .06),
  move: () => tone(300, .16, 'sine', .05, 420),
  hit: () => { tone(180, .14, 'square', .09, 90); tone(90, .2, 'sine', .14, 55); },
  crit: () => { tone(880, .12, 'square', .08, 1400); tone(140, .25, 'sawtooth', .1, 60, .02); },
  miss: () => tone(520, .18, 'sine', .06, 240),
  heal: () => { tone(523, .16, 'sine', .08); tone(784, .22, 'sine', .08, null, .1); },
  death: () => tone(320, .45, 'sawtooth', .09, 60),
  turn: () => { tone(440, .14, 'triangle', .09); tone(659, .2, 'triangle', .09, null, .12); },
  enemyTurn: () => { tone(196, .2, 'triangle', .1); tone(147, .3, 'triangle', .1, null, .14); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .34, 'triangle', .1, null, i * .16)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .4, 'triangle', .1, null, i * .2)),
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
};
