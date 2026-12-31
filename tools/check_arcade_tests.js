// Are the Arcade tests any good? They must pass on modes.js and fail on broken copies of it.  Run: node tools/check_arcade_tests.js
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), root = path.join(__dirname, '..');
const code = fs.readFileSync(root + '/modes.js', 'utf8'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'late-arcade-')); fs.mkdirSync(tmp + '/tools');
for (const f of ['sim.js', 'pieces.js', 'obstacles.js', 'kept.js', 'routes.js', 'tools/test_arcade.js']) fs.copyFileSync(`${root}/${f}`, `${tmp}/${f}`);
const run = src => { fs.writeFileSync(tmp + '/modes.js', src); return spawnSync('node', ['--test', 'tools/test_arcade.js'], { cwd: tmp, encoding: 'utf8', timeout: 30000 }); };
const broken = {
  'a fall keeps the multiplier': ["if (e.includes('fall')) { this.times = 1; return 0; }", "if (e.includes('fall')) return 0;"],
  'the multiplier has no limit': ['Math.min(this.times + c.times_step, c.times_max)', 'this.times + c.times_step'],
  'the multiplier never grows': ['Math.min(this.times + c.times_step, c.times_max)', 'this.times'],
  'points are not multiplied': ['add = Math.round(add * this.times)', 'add = Math.round(add)'],
  'a sweep pays nothing': ["for (const k of ['corner', 'sweep', 'clean'])", "for (const k of ['corner', 'clean'])"],
  'a perfect save pays twice': ['add += p.perfect; else if', 'add += p.perfect; if'],
  'metres do not count': ['return this.points + Math.floor(this.metres);', 'return this.points;'],
  'corners are not counted': ['this.corners++;', ''],
  'points after the end': ['track(sim) {\n    if (this.over) return 0;', 'track(sim) {'],
  'the seed is ignored': ['const c = MODE_CONFIG.arcade, rnd = dice(seed)', 'const c = MODE_CONFIG.arcade, rnd = dice(1)'],
  'streets can loop back': ['same >= 2 ? -side :', 'same >= 99 ? -side :'],
  'it never gets harder': ['const hard = Math.min(k / c.ramp, 1)', 'const hard = 0'],
};
let r = run(code), ok = r.status === 0; console.log(ok ? 'PASS  tests pass on the real modes.js' : 'FAIL  tests fail on the real modes.js:\n' + (r.stdout.match(/^\s*not ok.*|^\s*error:.*/gm) || [r.stdout.slice(-600) + r.stderr.slice(-600)]).join('\n'));
if (ok) for (const [name, [a, b]] of Object.entries(broken)) { if (!code.includes(a)) { console.log(`FAIL  (checker out of date) ${name}`); ok = false; continue; } const caught = run(code.replace(a, b)).status !== 0; ok = ok && caught; console.log(`${caught ? 'PASS  caught' : 'FAIL  missed'}: ${name}`); }
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
