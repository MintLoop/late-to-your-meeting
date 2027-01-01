// The reviewer's test for submitted levels. The worker tunes against check_level.js, so this uses seeds it has not seen,
// more runs, and steadier and shakier thumbs.  Run: node tools/bulk_test.js [LVL-001 ...]
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../levels/candidates');
const { makeDay } = require('../sim.js'), { random, playDay } = require('./bots.js'), { check, readBrief, TIERS } = require('./check_level.js');
const N = 3000, SEED = 5000000, MARGIN = 0.03;      // a level tuned right to the edge of its tier may drift this far
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => f.slice(0, -5));
const load = id => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, 'utf8'));
const pct = v => (100 * v).toFixed(0).padStart(3) + '%';
let bad = 0;
console.log('level    tier    bot wins (steady 0.06 / normal 0.12 / shaky 0.20 s)   falls  comeback after overshoot  verdict');
for (const id of ids) {
  const level = load(id), brief = readBrief(id), day = makeDay(level), notes = [];
  const others = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== id + '.json').map(f => load(f.slice(0, -5)));
  const again = check(level, brief, { n: 1000, others });
  if (!again.ok) notes.push(...again.checks.filter(c => !c.ok).map(c => c.name));
  const rate = sd => { let w = 0, f = 0; for (let i = 0; i < N; i++) { const m = playDay('careful', day, { rng: random(SEED + i), sd }); w += m.state === 'WIN'; f += m.falls; } return [w / N, f / N]; };
  const [steady] = rate(0.06), [normal, falls] = rate(0.12), [shaky] = rate(0.20), [lo, hi] = TIERS[brief.tier];
  if (normal < lo - MARGIN || normal > hi + MARGIN) notes.push(`fresh seeds give ${pct(normal)}, outside ${brief.tier}`);
  if (steady < shaky) notes.push('better timing does not help');
  let past = 0, back = 0;
  for (let i = 0; i < N; i++) { const g = playDay('greedy', day, { rng: random(SEED + i), sd: 0.12 }); if (g.maxS > day.door_s1) { past++; back += g.state === 'WIN'; } }
  bad += notes.length > 0;
  console.log(`${id}  ${brief.tier.padEnd(6)}  ${pct(steady)} / ${pct(normal)} / ${pct(shaky)}${' '.repeat(33)}${falls.toFixed(2)}   ${pct(past ? back / past : 0)}${' '.repeat(22)}${notes.length ? 'REJECT: ' + notes.join('; ') : 'ok'}`);
}
process.exit(bad ? 1 : 0);
