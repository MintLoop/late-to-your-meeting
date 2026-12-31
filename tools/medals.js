// Medal times for errands, measured with the bots.  Run: node tools/medals.js        checks errands.js
//                                                       node tools/medals.js write  fills in or updates its medal times
// gold: a skilled run with a little to spare. silver: a careful run without a mistake. bronze: a careful run with a fall or so.
const fs = require('fs'), path = require('path'), { Sim } = require('../sim.js'), { course } = require('../modes.js'), { Bot } = require('./bots.js');
function run(errand, version, kind) {
  const m = new Sim(course({ ...errand, routes: { [version]: { ...errand.routes[version], medals: undefined }, A: errand.routes.A } }, version)), b = new Bot(kind); let leg = 0;
  while (!m.done) { m.update(b.act(m)); if (m.leg !== leg) { leg = m.leg; b.errors = {}; } }
  return { time: m.state === 'WIN' ? m.tick / 60 : null, skids: m.skids, bumps: m.bumps };
}
function times(errand, version) {
  const fast = run(errand, version, 'skilled'), safe = run(errand, version, 'careful'); if (fast.time === null || safe.time === null) return null;
  const best = Math.min(fast.time, safe.time), up = v => Math.ceil(v * 10) / 10, gold = up(best * 1.04), silver = Math.max(up(safe.time * 1.03), up(gold * 1.1)); return { medals: [gold, silver, up(silver * 1.22)], fast, safe };
}
const measure = e => ({ ...e, routes: Object.fromEntries(Object.entries(e.routes).map(([k, r]) => [k, { ...r, medals: times(e, k).medals }])) });
module.exports = { times, measure };
if (require.main === module) {
  const file = path.join(__dirname, '../errands.js'), all = require(file); let src = fs.readFileSync(file, 'utf8'), ok = true;
  for (const e of all) for (const [k, r] of Object.entries(e.routes)) {
    const t = times(e, k); if (!t) { console.log(`FAIL  ${e.name} ${k}: the bots cannot finish it`); ok = false; continue; }
    const same = JSON.stringify(r.medals) === JSON.stringify(t.medals);
    if (process.argv[2] === 'write') { const at = src.indexOf(`id: '${e.id}'`), from = src.indexOf(`${k}: { `, at), brace = from + `${k}: { `.length; if (at < 0) continue; const old = src.slice(brace).match(/^medals: \[[^\]]*\], /); src = src.slice(0, brace) + `medals: [${t.medals.join(', ')}], ` + src.slice(brace + (old ? old[0].length : 0)); }
    else if (!same) { ok = false; console.log(`FAIL  ${e.name} ${k}: medals are ${JSON.stringify(r.medals)}, measured ${JSON.stringify(t.medals)}. Run: node tools/medals.js write`); }
    console.log(`${e.name} ${k} ${r.style}: ${t.medals.join(' / ')}  (skilled ${t.fast.time.toFixed(1)} s, ${t.fast.skids} skids; careful ${t.safe.time.toFixed(1)} s, ${t.safe.skids} skids, ${t.safe.bumps} bumps)`);
  }
  if (process.argv[2] === 'write') fs.writeFileSync(file, src); console.log(`RESULT: ${ok || process.argv[2] === 'write' ? 'PASS' : 'FAIL'}`); process.exit(ok || process.argv[2] === 'write' ? 0 : 1);
}
