// Puts a finished training log into the game as fly.js: every run's time, and the tape of each run that set a new best.  Run: node tools/fly/publish.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), B = require('./body.js'), R = require('../../replay.js'), log = JSON.parse(fs.readFileSync(root + '/.fly/real-log.json'));
const input = n => R.tidy({ press: n & 1, held: n & 2, swipe: n & 4, flick: n & 8 ? -1 : n & 16 ? 1 : 0 });
let best = Infinity; const runs = log.map(r => {
  const out = { run: r.run, streets: r.practised, time: r.finished ? r.time : null, metres: Math.round(r.metres), falls: r.falls }; if (!r.finished || r.time >= best) return out; best = r.time;
  const t = new R.Tape(); r.input.forEach(n => t.add(input(n))); const m = new B.Sim(B.race()); for (const i of R.read(t.text)) m.update(i); if (m.state !== 'WIN' || Math.abs(m.tick / 60 - r.time) > 0.01) throw new Error(`run ${r.run} does not replay`); return { ...out, tape: t.text };
});
const { times } = require('../medals.js'), errand = { ...B.RACE, routes: { A: { medals: times(B.RACE, 'A').medals, ...B.RACE.routes.A } } };
fs.writeFileSync(root + '/fly.js', `// Made by tools/fly/publish.js. The fly's training runs on the race street, in order. A tape is the run itself, for the ghost.
// Steered by a simulation of a fruit fly's wiring map, plus a small trained layer. How, and how it compares: tools/fly/README.md
// The wiring map is FlyWire data (CC BY-NC 4.0). Leave this file out of any commercial version unless FlyWire agrees.
const FLY = ${JSON.stringify({ errand, runs }).replace(/"runs":/, '\n"runs":').replace(/\{"run"/g, '\n{"run"')};
if (typeof window !== 'undefined') window.FLY = FLY;
if (typeof module !== 'undefined') module.exports = FLY;
`); console.log(`${runs.length} runs, ${runs.filter(r => r.tape).length} ghosts, best ${best} s`);
