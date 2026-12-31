// Plays whole runs of every mode with the bots.  Run: node tools/gate_modes.js [weekend|arcade|classic|sleep]
const { Sim } = require('../sim.js'), { Weekend, Arcade, Classic, Sleep, BONUS_ROUTES } = require('../modes.js'), ROUTES = require('../routes.js'), { Bot, random } = require('./bots.js');
let ok = true; const check = (pass, text) => { ok = ok && !!pass; console.log(`${pass ? 'PASS' : 'FAIL'}  ${text}`); };
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a', N = 300, only = process.argv[2];
function play(run, kind, rng, sd, limit = 1e9) {
  const m = new Sim(run.route, run.carry), b = new Bot(kind, rng, sd);
  while (!m.done && m.tick < limit) { m.update(b.act(m)); if (run.track) run.track(m.events); }
  run.finish(m); return m;
}
const friday = (rng, sd, kind = 'careful') => { const w = new Weekend(); while (w.phase === 'commute') play(w, kind, rng, sd); return w; };

if (!only || only === 'weekend') {
console.log('Weekend: a skilled player can always go on');
for (const pick of ['double', 'restaurant', 'karaoke']) {
  const w = friday(null, 0, 'skilled'); let weeks = 1, last = '';
  while (w.phase === 'friday' && weeks < 6) { w.choose(pick); if (w.phase === 'bonus') { const m = play(w, 'skilled'); last += w.pending ? '' : ` (missed ${pick}: ${m.state} at ${m.s.toFixed(0)} m)`; } while (w.phase === 'commute') { const m = play(w, 'skilled'); if (w.over) last += ` lost ${m.day.name}, ${m.skids} skids, HP ${m.hp.toFixed(0)}`; } if (w.phase === 'friday') weeks++; }
  check(weeks >= 3 && !last.includes('missed'), `always ${pick}: ${weeks} weeks${last}, score ${w.score}`);
}
console.log(`Weekend: from a cleared Friday, how risky is each choice? (${N} human-like runs, sd 0.12 s)`);
const base = friday(null, 0, 'skilled'), odds = {};
for (const pick of ['double', 'restaurant', 'karaoke']) {
  let bonus = 0, cleared = 0, sum = 0;
  for (let i = 0; i < N; i++) { const w = new Weekend(), rng = random(i + 1); Object.assign(w, { score: 500, phase: 'friday', fridays: 1, carry: { ...base.carry } }); w.choose(pick); if (w.phase === 'bonus') { play(w, 'careful', rng, 0.12); bonus += w.pending > 0; } while (w.phase === 'commute') play(w, 'careful', rng, 0.12); cleared += w.phase === 'friday'; sum += w.score; }
  odds[pick] = bonus / N; console.log(`      ${pick.padEnd(10)} ${pick === 'double' ? '' : 'bonus ' + pct(bonus, N) + ', '}week cleared ${pct(cleared, N)}, average score ${(sum / N).toFixed(0)}`);
}
check(odds.restaurant > odds.karaoke + 0.1 && odds.karaoke > 0.3, 'karaoke is clearly harder than the restaurant, and still possible');

}
if (!only || only === 'classic') {
console.log('Classic');
const perfect = new Classic(ROUTES); while (!perfect.over && perfect.score < 40) play(perfect, 'careful');
check(perfect.score >= 16, `a mistake-free bot gets through all 16 routes (streak ${perfect.score}${perfect.over ? ', lost on ' + perfect.route.name : ' and counting'})`);
const streaks = []; for (let i = 0; i < N; i++) { const c = new Classic(ROUTES), rng = random(i + 1); while (!c.over && c.score < 100) play(c, 'careful', rng, 0.12); streaks.push(c.score); } streaks.sort((a, b) => a - b);
check(streaks[N >> 1] >= 3 && streaks[N >> 1] <= 12, `human-like streak: median ${streaks[N >> 1]}, best tenth ${streaks[N * 0.9 | 0]}, best ${streaks[N - 1]}`);
const mash = new Classic(ROUTES); play(mash, 'swipe'); check(mash.score === 0, 'endless swiping loses the first route');

}
if (!only || only === 'arcade') {
console.log('Arcade');
const runs = (kind, sd, n) => { const out = []; for (let i = 0; i < n; i++) { const a = new Arcade(i + 1), m = new Sim(a.route), b = new Bot(kind, random(i + 1), sd); let leg = 0; while (!m.done && m.tick < 36000) { m.update(b.act(m)); a.track(m); if (m.leg !== leg) { leg = m.leg; b.errors = {}; } } out.push([a.corners, a.score]); } return k => out.map(o => o[k]).sort((x, y) => x - y); };
const at = (list, q) => list[Math.floor((list.length - 1) * q)], shaky = runs('careful', 0.2, 60), human = runs('careful', 0.12, 40), best = runs('skilled', 0, 5);
check(at(shaky(0), 0.5) >= 5 && at(shaky(0), 0.5) <= 15, `a shaky player: median ${at(shaky(0), 0.5)} corners, ${at(shaky(1), 0.5)} points; best tenth ${at(shaky(0), 0.9)}`);
check(at(human(0), 0.5) >= 12 && at(human(0), 0.5) <= 35, `a steady player: median ${at(human(0), 0.5)} corners, ${at(human(1), 0.5)} points`);
check(at(best(0), 0) >= 40, `a skilled player is never cheated: at least ${at(best(0), 0)} corners in 10 minutes`);
for (const k of ['walk', 'swipe']) check(at(runs(k, 0, 10)(0), 1) <= 1, `${k === 'walk' ? 'walking' : 'endless swiping'} gets nowhere`);
}
if (!only || only === 'sleep') {
console.log('Sleep Deprivation');
const nights = []; for (let i = 0; i < 60; i++) { const z = new Sleep(i + 1); play(z, 'careful', random(i + 1), 0.12, 18000); nights.push([z.checks, z.score]); } const mid = k => nights.map(x => x[k]).sort((a, b) => a - b)[nights.length >> 1];
check(mid(0) >= 4 && mid(0) <= 20, `human-like night: median ${mid(0)} time checks, combo ${mid(1)}`);
let dead = 0; for (let i = 0; i < 40; i++) { const z = new Sleep(i + 1); play(z, 'walk', null, 0, 3000); dead += z.checks === 0; } check(dead === 40, 'walking never reaches the first time check');
}
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
