// Trains the small layer on top of the wiring map and records every race it runs.  Run: node tools/fly/train.js real|scrambled|none [generations]
//   real       the fly's wiring map
//   scrambled  the same neurons and strengths, linked at random: does the wiring itself matter?
//   none       no map, the layer reads the senses directly: how much is the layer doing alone?
// Generation 0 watches the teacher drive. After that the fly drives, and the teacher only marks what it would have done (DAgger).
const fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process'), B = require('./body.js'), root = path.join(__dirname, '../..'), dir = path.join(root, '.fly');
const NET = process.argv[2] || 'real', GENS = +(process.argv[3] || 12), LOOK = 600, PY = path.join(root, '../fly-brain/external/venv-pilot/bin/python'), map = JSON.parse(fs.readFileSync(dir + '/map.json'));
const f = n => `${dir}/${NET}-${n}`, inputs = Object.values(map.channels).flatMap((list, c) => list.map(i => [i, c])); fs.writeFileSync(f('in'), Buffer.from(Int32Array.from(inputs.flat()).buffer));
class Map_ {                                              // the simulation as a separate program, one question and answer per game tick
  constructor(seed, readout, size) { this.size = size * 4; this.p = spawn(dir + '/brain', [`${dir}/${NET}`, String(seed), readout, f('in')], { stdio: ['pipe', 'pipe', 'inherit'] }); this.buf = []; this.have = 0; this.p.stdout.on('data', d => { this.buf.push(d); this.have += d.length; this.pump(); }); }
  pump() { if (this.want && this.have >= this.size) { const all = Buffer.concat(this.buf), a = new Float32Array(this.size / 4); Buffer.from(a.buffer).set(all.subarray(0, this.size)); this.buf = [all.subarray(this.size)]; this.have -= this.size; const w = this.want; this.want = null; w(a); } }
  ask(r) { return new Promise(ok => { this.want = ok; this.p.stdin.write(Buffer.from(r.buffer)); this.pump(); }); }
  end() { this.p.stdin.end(); }
}
let ro, K, layer = null;
const choose = x => { let best = -1e9, move = 0; for (let c = 0; c < 5; c++) { let s = layer[2 * K + c * (K + 1) + K]; for (let i = 0; i < K; i++) s += (x[i] - layer[i]) / layer[K + i] * layer[2 * K + c * (K + 1) + i]; if (s > best) { best = s; move = c; } } return move; };
async function run(street, seed, driver, save, watch) {
  const m = new B.Sim(street), t = new B.Thumb(), net = NET === 'none' ? null : new Map_(seed, watch ? '-' : f('ro'), watch ? map.neurons : K), X = [], Y = [], input = [], trail = [];
  while (!m.done && m.tick < 60 * 60) {
    const s = B.senses(m), x = net ? await net.ask(s) : s; if (watch) watch(x);
    const right = B.teacher(m), move = driver === 'teacher' ? right : m.state === 'MOVE' || m.state === 'SKID' ? choose(x) : 5;
    if (save) { X.push(Float32Array.from(x)); Y.push(right); }
    const i = t.act(m, move); input.push((i.press ? 1 : 0) | (i.held ? 2 : 0) | (i.swipe ? 4 : 0) | (i.flick < 0 ? 8 : i.flick > 0 ? 16 : 0)); m.update(i); trail.push([m.leg, m.x, m.s]);
  }
  if (net) net.end();
  if (save) { const all = new Float32Array(X.length * K); X.forEach((x, i) => all.set(x, i * K)); fs.writeFileSync(save + '.x', Buffer.from(all.buffer)); fs.writeFileSync(save + '.y', Buffer.from(Uint8Array.from(Y))); }
  return { won: m.state === 'WIN', time: +(m.tick / 60).toFixed(2), metres: +m.metres.toFixed(1), falls: m.falls, bumps: m.bumps, skids: m.skids, input };
}
(async () => {
  if (NET === 'none') K = 12; else {                       // which neurons to listen to: the 600 that vary most, never the ones we drive ourselves
    const n = map.neurons, sum = new Float64Array(n), sq = new Float64Array(n); let c = 0;
    await Promise.all([1, 2, 3].map(i => run(B.practice(i), i, 'teacher', null, x => { c++; for (let q = 0; q < n; q++) if (x[q]) { sum[q] += x[q]; sq[q] += x[q] * x[q]; } })));
    const own = new Set(inputs.map(q => q[0])), v = Array.from(sum, (s, i) => [own.has(i) ? 0 : sq[i] / c - (s / c) ** 2, i]).sort((a, b) => b[0] - a[0]), alive = v.filter(q => q[0] > 1e-4).length;
    ro = v.slice(0, LOOK).map(q => q[1]); K = LOOK; fs.writeFileSync(f('ro'), Buffer.from(Int32Array.from(ro).buffer)); console.log(`${NET}: ${alive} neurons respond beyond the ones we drive`);
  }
  const data = [], log = []; let best = Infinity;
  for (let g = 0; g <= GENS; g++) {
    const t0 = Date.now(), jobs = [0, 1, 2, 3, 4, 5].map(i => ({ street: B.practice(100 + g * 6 + i), save: f(`g${g}-${i}`) })); jobs.push({ street: B.race(), save: f(`g${g}-race`) });
    const ran = g === 0 ? await Promise.all(jobs.map((j, i) => run(j.street, 1000 + i, 'teacher', j.save))) : await Promise.all(jobs.map((j, i) => run(j.street, g * 50 + i, 'fly', j.save)));
    if (g) { const r = ran[6]; if (r.won) best = Math.min(best, r.time); log.push({ run: g, practised: data.length, finished: r.won, time: r.time, metres: r.metres, falls: r.falls, bumps: r.bumps, best: best === Infinity ? null : best, practice: ran.slice(0, 6).filter(q => q.won).length, input: r.input }); console.log(`${NET} run ${g}: ${r.won ? r.time.toFixed(2) + ' s' : 'did not finish, ' + r.metres + ' m'}, falls ${r.falls}, bumps ${r.bumps}, best ${best === Infinity ? '-' : best.toFixed(2)}, finished ${ran.slice(0, 6).filter(q => q.won).length}/6 new streets (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
    data.push(...jobs.map(j => j.save)); const fit = spawnSync(PY, ['-B', __dirname + '/fit.py', ...data, '--', String(K), f('layer')], { encoding: 'utf8' }); if (fit.status) throw new Error(fit.stderr); if (g % 4 === 0) console.log('   ' + fit.stdout.trim());
    const b = fs.readFileSync(f('layer')); layer = new Float32Array(b.buffer, b.byteOffset, b.length / 4); fs.writeFileSync(f('log.json'), JSON.stringify(log));
  }
})();
