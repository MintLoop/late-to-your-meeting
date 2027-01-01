// Puts a finished training log into the game as fly.js: every run's time, and three difficulty levels.  Run: node tools/fly/publish.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), B = require('./body.js'), R = require('../../replay.js'), { mode, source, log } = JSON.parse(fs.readFileSync(root + '/.fly/hemibrain/real-log.json'));
if (mode !== 'real' || source !== '07d8946eb0c4e3a5cb23d5769c9817847494f9fcadbc0ca239eed7bbd5555cf7') throw Error('Expected Hemibrain v1.2 training');
const timesWon = [...new Set(log.filter(r => r.finished).map(r => r.time))].sort((a,b) => a-b);
if (timesWon.length < 3) throw Error('Need three distinct finishes');
const targets = new Set([timesWon[0], timesWon[Math.floor(timesWon.length/2)], timesWon.at(-1)]);
const input = n => R.tidy({ press: n & 1, held: n & 2, swipe: n & 4, flick: n & 8 ? -1 : n & 16 ? 1 : 0 });
let best = Infinity; const runs = log.map(r => {
  const out = { run: r.run, streets: r.practised, time: r.finished ? r.time : null, metres: Math.round(r.metres), falls: r.falls }; if (!r.finished || !targets.delete(r.time)) return out; best = Math.min(best,r.time);
  const t = new R.Tape(); r.input.forEach(n => t.add(input(n))); const m = new B.Sim(B.race()); for (const i of R.read(t.text)) m.update(i); if (m.state !== 'WIN' || Math.abs(m.tick / 60 - r.time) > 0.01) throw new Error(`run ${r.run} does not replay`); return { ...out, tape: t.text };
});
const { times } = require('../medals.js'), errand = { ...B.RACE, routes: { A: { medals: times(B.RACE, 'A').medals, ...B.RACE.routes.A } } };
fs.writeFileSync(root + '/fly.js', `// Made by tools/fly/publish.js. The fly's training runs on the race street, in order. A tape is the run itself, for the ghost.
// Adapted from HHMI Janelia FlyEM Hemibrain v1.2, Scheffer et al. (2020), CC BY 4.0.
// Weighted graph projection and trained game controller. See NOTICES.txt and tools/fly/README.md.
const FLY = ${JSON.stringify({ model: 'hemibrain-v1.2', source, errand, runs }).replace(/"runs":/, '\n"runs":').replace(/\{"run"/g, '\n{"run"')};
if (typeof window !== 'undefined') window.FLY = FLY;
if (typeof module !== 'undefined') module.exports = FLY;
`); console.log(`${runs.length} runs, ${runs.filter(r => r.tape).length} ghosts, best ${best} s`);
