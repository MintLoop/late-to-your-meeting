// How hard are the signature skill checks? Plays many runs with three kinds of player.  Run: node tools/gate_feats.js
const { Sim } = require('../sim.js'), { Arcade, Weekend, Feats } = require('../modes.js'), { SIGNATURE } = require('../wardrobe.js'), { Bot, random } = require('./bots.js'), N = 80;
function arcade(kind, sd, i) { const a = new Arcade(i + 1), f = new Feats(), m = new Sim(a.route), b = new Bot(kind, random(i + 1), sd); let leg = 0; while (!m.done && m.tick < 18000) { m.update(b.act(m)); f.track(m.events); if (m.leg !== leg) { leg = m.leg; b.errors = {}; } } return f.best; }
function week(kind, sd, i) {
  const w = new Weekend(), f = new Feats(), rng = random(i + 1);
  while (!w.over && w.fridays < 4) { const m = new Sim(w.route, w.carry), b = new Bot(kind, rng, sd); while (!m.done) { m.update(b.act(m)); f.track(m.events); } w.finish(m); if (w.phase === 'friday') { f.friday(w.kind); f.monday(); w.choose('double'); } }
  return f.best;
}
const players = [['shaky', 'careful', 0.2], ['steady', 'careful', 0.12], ['skilled', 'skilled', 0]].map(([name, kind, sd]) => [name, Array.from({ length: N }, (_, i) => [arcade(kind, sd, i), week(kind, sd, i)])]);
console.log('Share of runs that pass (the better of Arcade and Work Week)');
for (const [id, s] of Object.entries(SIGNATURE)) console.log(`${s.task.padEnd(52)}${players.map(([name, runs]) => `${name} ${Math.round(100 * Math.max(...[0, 1].map(k => runs.filter(r => r[k][s.feat] >= s.need).length)) / N)}%`).join('  ')}`);
