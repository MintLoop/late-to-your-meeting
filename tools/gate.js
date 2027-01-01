// Balance gate from docs/V2_DECISIONS.md.  Run: node tools/gate.js
const { DAYS } = require('../sim.js'), { random, playDay, playWeek } = require('./bots.js'), { rested } = require('../modes.js');
const SD = 0.12, N = 2000;
let ok = true;
const check = (pass, text) => { ok = ok && pass; console.log(`${pass ? 'PASS' : 'FAIL'}  ${text}`); };
const secs = m => (m.left / 60).toFixed(1), pct = (n, d) => (100 * n / d).toFixed(1) + '%';
const spare = { spare: 180 };
// Later clocks lean on time banked earlier in the week, so checks 2, 4 and 5 start each day with what the skilled bot
// really brings to it. Monday starts with nothing.
const morning = []; { let c = {}; for (const d of DAYS) { morning.push(c); c = rested(playDay('skilled', d, { carry: c }).carry); } }

console.log('\n1. Walking the whole block is late, even with 3 s carried over');
for (const d of DAYS) { const m = playDay('walk', d, { carry: spare }); check(m.state === 'LATE', `${d.name}: ${m.state} at ${m.s.toFixed(1)} m of ${d.door}`); }

console.log('\n2. Skilled play (late braking, flicking into dry doorways) makes every day with 0.3 to 3 s left and no skids');
for (const d of DAYS) { const m = playDay('skilled', d, { carry: morning[d.index] }); const l = m.left / 60; check(m.state === 'WIN' && m.skids === 0 && l >= 0.3 && l <= 3, `${d.name}: ${m.state}, ${secs(m)} s left, ${m.skids} skids, SP ${m.sp.toFixed(0)}`); }

console.log('\n3. Endless swiping wipes out at the first ice');
for (const d of DAYS) { const m = playDay('swipe', d), i = m.log.find(e => e.includes('skid')), f = m.log.find(e => e.includes('fall')); check(!!i && !!f && i[1] >= d.ice[0].s0 && i[1] <= d.ice[0].s1 + 0.1 && m.state !== 'WIN', `${d.name}: skid at ${i && i[1]} m after ${(i[0] / 60).toFixed(1)} s, ends ${m.state}`); }

console.log('\n4. One wipeout is survivable, Monday to Wednesday, after a skilled week so far');
for (const d of DAYS.slice(0, 3)) { const m = playDay('clumsy', d, { carry: morning[d.index] }); check(m.state === 'WIN' && m.falls === 1, `${d.name}: ${m.state}, ${m.falls} fall, HP ${m.hp.toFixed(0)}, ${secs(m)} s left`); }

console.log(`\n5. Final turn at full speed slides past; turning back sometimes still wins (${N} runs, sd ${SD} s)`);
for (const d of DAYS) {
  let past = 0, back = 0, fast = 0;
  for (let i = 0; i < N; i++) { const m = playDay('greedy', d, { rng: random(i + 1), sd: SD, carry: morning[d.index] }); if (m.turnSpeed < 4) continue; fast++; if (m.maxS > d.door_s1) { past++; if (m.state === 'WIN') back++; } }
  check(fast > N * 0.1 && past / fast > 0.8 && back / past > 0.05 && back / past < 0.95, `${d.name}: of ${fast} that arrived fast, past the door ${pct(past, fast)}, of those still wins ${pct(back, past)}`);
}

console.log(`\n6. Human-like bot: few runs end on Monday, most midweek, and 5 to 10% clear Friday (${N} weeks, sd ${SD} s)`);
const weeks = config => { const r = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) { const w = playWeek('careful', { rng: random(i + 1), sd: SD, config }); for (let k = 0; k <= w.made; k++) r[k]++; } return r; };
const reached = weeks();
const ends = DAYS.map((d, i) => (reached[i] - reached[i + 1]) / N);
check(reached[5] / N >= 0.05 && reached[5] / N <= 0.10, `finishes ${pct(reached[5], N)}. Survives ${DAYS.map((d, i) => `${d.name.slice(0, 3)} ${pct(reached[i + 1], N)}`).join(', ')}`);
check(ends[0] < 0.1 && ends[0] < ends[1] && ends[1] < ends[2] && ends[2] === Math.max(...ends) && ends[2] > ends[4], `runs end on ${DAYS.map((d, i) => `${d.name.slice(0, 3)} ${(100 * ends[i]).toFixed(0)}%`).join(', ')}`);
console.log(`      for comparison, carrying no spare time at all: ${pct(weeks({ carry_ticks: 0 })[5], N)}`);
{ const no = [0, 0]; for (let i = 0; i < N; i++) { const w = playWeek('careful', { rng: random(i + 1), sd: SD, thirst: -1 }); no[0] += w.made === 5; } console.log(`      never buying coffee: ${pct(no[0], N)}`); }
console.log(`\nRESULT: ${ok ? 'PASS' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
