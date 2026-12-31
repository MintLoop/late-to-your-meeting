// A recorded run must come out the same when it is played again.  Run: node --test tools/test_replay.js
const test = require('node:test'), assert = require('node:assert/strict'), { Sim } = require('../sim.js'), { Arcade, Errand, Weekend } = require('../modes.js'), E = require('../errands.js'), R = require('../replay.js'), { Bot, random } = require('./bots.js');
function record(sim, bot, each) { const t = new R.Tape(); let leg = 0; while (!sim.done) { const i = R.tidy(bot.act(sim)); t.add(i); sim.update(i); if (each) each(sim); if (sim.leg !== leg) { leg = sim.leg; bot.errors = {}; } } return t.text; }
test('tape: writes and reads every kind of input', () => {
  const list = [{ press: true, held: true }, { held: true }, { held: true }, { held: true, swipe: true, steer: -0.337 }, { flick: -1 }, { flick: 1, steer: 1 }, { buy: true }, {}, {}, {}].map(R.tidy), t = new R.Tape(); list.forEach(i => t.add(i));
  assert.deepEqual([...R.read(t.text)], list); assert.equal(t.text, t.text, 'reading the text does not change it'); t.add(R.tidy({})); assert.equal([...R.read(t.text)].length, 11);
  assert.throws(() => [...R.read('2sg*zzzzzz')]);
});
test('arcade, errands and work weeks replay to the same result', () => {
  for (const seed of [3, 8]) { const a = new Arcade(seed), m = new Sim(a.route), text = record(m, new Bot('careful', random(seed), 0.2), s => a.track(s)), p = R.play({ kind: 'arcade', seed, parts: [text] }); assert.equal(p.score, a.score); assert.ok(p.won); assert.ok(text.length < m.tick, 'and the record is small'); }
  for (const e of E.slice(0, 4)) for (const version of Object.keys(e.routes)) { const x = new Errand(e, version), m = new Sim(x.route), text = record(m, new Bot('skilled')); x.finish(m); assert.equal(R.play({ kind: 'errand', errand: e.id, version, parts: [text] }).time, x.time); }
  const w = new Weekend(), parts = [], picks = []; while (!w.over) { if (w.phase === 'friday') { const pick = w.fridays === 1 ? 'karaoke' : w.fridays === 2 ? 'double' : 'pto'; picks.push(pick); w.choose(pick); continue; } const m = new Sim(w.route, w.carry); parts.push(record(m, new Bot('skilled'))); w.finish(m); }
  const p = R.play({ kind: 'weekend', parts, picks }); assert.equal(p.score, w.score); assert.equal(p.fridays, 3); assert.ok(p.yen > 0);
  assert.equal(R.play({ kind: 'weekend', parts, picks: [picks[0], picks[1]] }).yen, 0, 'an unfinished run is worth nothing yet');
});
