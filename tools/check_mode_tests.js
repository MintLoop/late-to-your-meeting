// Are the mode tests any good? They must pass on modes.js and fail on broken copies of it.  Run: node tools/check_mode_tests.js
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), root = path.join(__dirname, '..');
const code = fs.readFileSync(root + '/modes.js', 'utf8'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'late-modes-')); fs.mkdirSync(tmp + '/tools');
fs.copyFileSync(root + '/sim.js', tmp + '/sim.js'); for (const f of ['routes.js', 'pieces.js', 'obstacles.js', 'kept.js', 'wardrobe.js', 'skins.js', 'scenery.js', 'themes.js', 'errands.js']) if (fs.existsSync(`${root}/${f}`)) fs.copyFileSync(`${root}/${f}`, `${tmp}/${f}`);
fs.copyFileSync(root + '/tools/test_modes.js', tmp + '/tools/test_modes.js');
const run = src => { fs.writeFileSync(tmp + '/modes.js', src); return spawnSync('node', ['--test', 'tools/test_modes.js'], { cwd: tmp, encoding: 'utf8', timeout: 30000 }); };
const broken = {
  'double pays one times the stake': ['base * 2 + earned : 0', 'base + earned : 0'],
  'double keeps the stake on a loss': ['base * 2 + earned : 0', 'base * 2 + earned : base'],
  'warrior loses the locked score': ['base - Math.round(base * MODE_CONFIG.warrior_penalty)', '0'],
  'warrior forgets the bonus': ['base + earned + bonus : base', 'base + earned : base'],
  'failed warrior week is free': [' - Math.round(base * MODE_CONFIG.warrior_penalty)', ''],
  'failed bonus still pays': ['won ? MODE_CONFIG.bonus[this.night] : 0', 'MODE_CONFIG.bonus[this.night]'],
  'failed bonus ends the run': ["this.newWeek(); this.phase = 'commute'; this.day = 0;\n      return;", "this.newWeek(); this.phase = won ? 'commute' : 'over'; this.day = 0;\n      return;"],
  'Friday can be chosen twice': ["if (this.phase !== 'friday') return false;", ''],
  'second week does not stake the total': ['this.base = this.score;', 'this.base = 500;'],
  'a fall keeps the streak': ['this.streak = sim.falls ? 0 : this.streak + 1;', 'this.streak++;'],
  'no rest in the meeting': ['    this.carry = rested(this.carry);\n', ''],
  'early pays nothing': ['(sim.left || 0) / 60 * c.early', '0'],
  'every week pays the same': ['Math.round(this.last.total * payRate(this.week))', 'this.last.total'],
  'the shop gives credit': ['this.data.yen < price || ', ''],
  'a medal can be paid twice': ['prize[medal] - prize[old.medal]', 'prize[medal]'],
  'best can go down': ['score > this.data.best[mode]', 'score !== this.data.best[mode]'],
  'classic never ends': ["else this.phase = 'over';\n  }\n}\n\n// One endless", "\n  }\n}\n\n// One endless"],
  'a fall keeps the combo': ["if (events.includes('fall')) { this.combo = 0; return 0; }", "if (events.includes('fall')) return 0;"],
  'score is the last combo': ['Math.max(this.score, this.combo)', 'this.combo'],
  'sleep unlocks without a Friday': ['this.data.fridays > 0 && ', ''],
};
let r = run(code), ok = r.status === 0;
console.log(ok ? 'PASS  tests pass on the real modes.js' : 'FAIL  tests fail on the real modes.js:\n' + (r.stdout.match(/^\s*not ok.*|^\s*error:.*/gm) || [r.stdout.slice(-600) + r.stderr.slice(-600)]).join('\n'));
if (ok) for (const [name, [a, b]] of Object.entries(broken)) {
  if (!code.includes(a)) { console.log(`FAIL  (checker out of date) ${name}`); ok = false; continue; }
  const caught = run(code.replace(a, b)).status !== 0; ok = ok && caught; console.log(`${caught ? 'PASS  caught' : 'FAIL  missed'}: ${name}`);
}
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
