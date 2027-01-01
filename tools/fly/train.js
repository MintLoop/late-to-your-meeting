// Trains the small layer on top of the wiring map and records every race it runs.  Run: node tools/fly/train.js real|scrambled|none [generations]
//   real       the fly's wiring map
//   scrambled  the same neurons and strengths, linked at random: does the wiring itself matter?
//   none       no map, the layer reads the senses directly: how much is the layer doing alone?
// Generation 0 watches the teacher drive. After that the fly drives, and the teacher only marks what it would have done (DAgger).
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), B = require('./body.js'), root = path.join(__dirname, '../..'), dir = path.join(root, '.fly/hemibrain');
const NET = process.argv[2] || 'real', GENS = +(process.argv[3] || 6), PY = process.env.PYTHON || 'python3';
if (!['real','scrambled','none'].includes(NET)) throw Error('unknown map');
const map = NET === 'none' ? null : JSON.parse(fs.readFileSync(dir + '/' + NET + '.json'));
const K = map ? map.features.length : 12, f = n => `${dir}/${NET}-${n}`;
let layer = null;
function encode(s) {
  if (!map) return s;
  return Float32Array.from(map.features, row => {
    let sum = 0;
    for (let j = 0; j < s.length; j++) sum += row[j] * s[j];
    return Math.tanh(sum / 200);
  });
}
const choose = x => { let best = -1e9, move = 0; for (let c = 0; c < 5; c++) { let s = layer[2 * K + c * (K + 1) + K]; for (let i = 0; i < K; i++) s += (x[i] - layer[i]) / layer[K + i] * layer[2 * K + c * (K + 1) + i]; if (s > best) { best = s; move = c; } } return move; };
function run(street, driver, save) {
  const m = new B.Sim(street), t = new B.Thumb(), X = [], Y = [], input = [];
  while (!m.done && m.tick < 60 * 60) {
    const x = encode(B.senses(m));
    const right = B.teacher(m), move = driver === 'teacher' ? right : m.state === 'MOVE' || m.state === 'SKID' ? choose(x) : 5;
    if (save) { X.push(Float32Array.from(x)); Y.push(right); }
    const i = t.act(m, move); input.push((i.press ? 1 : 0) | (i.held ? 2 : 0) | (i.swipe ? 4 : 0) | (i.flick < 0 ? 8 : i.flick > 0 ? 16 : 0)); m.update(i);
  }

  if (save) { const all = new Float32Array(X.length * K); X.forEach((x, i) => all.set(x, i * K)); fs.writeFileSync(save + '.x', Buffer.from(all.buffer)); fs.writeFileSync(save + '.y', Buffer.from(Uint8Array.from(Y))); }
  return { won: m.state === 'WIN', time: +(m.tick / 60).toFixed(2), metres: +m.metres.toFixed(1), falls: m.falls, bumps: m.bumps, skids: m.skids, input };
}
  const data = [], log = []; let best = Infinity;
  for (let g = 0; g <= GENS; g++) {
    const t0 = Date.now(), jobs = [0, 1, 2, 3, 4, 5].map(i => ({ street: B.practice(100 + g * 6 + i), save: f(`g${g}-${i}`) })); jobs.push({ street: B.race(), save: f(`g${g}-race`) });
    const ran = jobs.map(j => run(j.street, g ? 'fly' : 'teacher', j.save));
    if (g) { const r = ran[6]; if (r.won) best = Math.min(best, r.time); log.push({ run: g, practised: data.length, finished: r.won, time: r.time, metres: r.metres, falls: r.falls, bumps: r.bumps, best: best === Infinity ? null : best, practice: ran.slice(0, 6).filter(q => q.won).length, input: r.input }); console.log(`${NET} run ${g}: ${r.won ? r.time.toFixed(2) + ' s' : 'did not finish, ' + r.metres + ' m'}, falls ${r.falls}, bumps ${r.bumps}, best ${best === Infinity ? '-' : best.toFixed(2)}, finished ${ran.slice(0, 6).filter(q => q.won).length}/6 new streets (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
    if (g === GENS) break;
    data.push(...jobs.map(j => j.save)); const fit = spawnSync(PY, ['-B', __dirname + '/fit.py', ...data, '--', String(K), f('layer')], { encoding: 'utf8' }); if (fit.error) throw fit.error; if (fit.status) throw new Error(fit.stderr); if (g % 4 === 0) console.log('   ' + fit.stdout.trim());
    const b = fs.readFileSync(f('layer')); layer = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  }
fs.writeFileSync(f('log.json'), JSON.stringify({ source: map?.source, mode: NET, log }));
