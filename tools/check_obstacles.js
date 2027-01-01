// Checks obstacle models.  Run: node tools/check_obstacles.js obstacles/candidates/OBS-001.json
const fs = require('fs'), { hex, far } = require('./theme_rules.js'), office = process.argv[2]?.endsWith('OBS-014.json'), deep = process.argv[3] === 'deep', KINDS = deep ? ['stopping', 'works'] : ['still', 'crossing', 'sliding'], EACH = deep ? 4 : 3, ALL = office ? 8 : KINDS.length * EACH;
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
const keys = (o, want, what) => check(o && typeof o === 'object' && Object.keys(o).sort().join() === [...want].sort().join(), `${what} needs exactly these fields: ${want.join(', ')}`);
const text = (s, max, what) => check(typeof s === 'string' && s.trim().length >= 3 && s.length <= max && !/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2013\u2014]/u.test(s) && !/\b(die|dead|death|kill|blood|fuck|shit|damn|hell)\b/i.test(s), `${what} must be 3 to ${max} characters, without exclamation marks, emoji, long dashes or swearing: "${s}"`);
let set = null; try { set = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); } catch (e) { check(false, e.message); }
if (set && keys(set, ['name', 'obstacles'], 'the set') && check(Array.isArray(set.obstacles) && set.obstacles.length === ALL, `exactly ${ALL} obstacles`)) {
  text(set.name, 24, 'set name');
  set.obstacles.forEach((o, i) => {
    const n = `${i} ${o && o.name}`; if (!keys(o, ['name', 'line', 'kind', 'boxes'], n)) return;
    text(o.name, 20, n + ' name'); text(o.line, 58, n + ' line'); check(KINDS.includes(o.kind), `${n}: kind must be ${KINDS.join(', ')}`);
    if (!check(Array.isArray(o.boxes) && o.boxes.length >= 5 && o.boxes.length <= 24, `${n}: 5 to 24 boxes`)) return;
    let lo = [9, 9, 9], hi = [-9, -9, -9], good = true;
    o.boxes.forEach((b, k) => { if (!keys(b, ['size', 'at', 'color', 'glow'], `${n} box ${k}`) || !check(hex(b.color) && typeof b.glow === 'boolean' && [b.size, b.at].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) && b.size.every(v => v >= 0.02), `${n} box ${k}: 3 numbers for size and at, a 6-digit hex color, glow true or false`)) { good = false; return; } for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b.at[a] - b.size[a] / 2); hi[a] = Math.max(hi[a], b.at[a] + b.size[a] / 2); } });
    if (!good) return; const [w, h, d] = hi.map((v, a) => v - lo[a]);
    check(Math.abs(lo[1]) < 0.06, `${n}: the lowest box must touch the ground, y 0 (it is at ${lo[1].toFixed(2)})`); check(Math.abs(lo[0] + hi[0]) < 0.2 && Math.abs(lo[2] + hi[2]) < 0.4, `${n}: centre it on x 0 and z 0`);
    const [least, most] = o.kind === 'works' ? [1.5, 1.9] : [0.35, 1.1]; check(w >= least && w <= most, `${n}: ${w.toFixed(2)} m wide, must be ${least} to ${most} so there is room to pass`); check(h >= 0.3 && h <= 2.1, `${n}: ${h.toFixed(2)} m high, must be 0.3 to 2.1`); check(d <= 2, `${n}: ${d.toFixed(2)} m long, at most 2`);
    check(new Set(o.boxes.map(b => b.color)).size >= 3, `${n}: use at least 3 colours`); check(o.boxes.some(b => far(b.color, '#82839a') > 110), `${n}: needs one colour that stands out from grey pavement`);
  });
  for (const k of KINDS) check(set.obstacles.filter(o => o.kind === k).length === (office ? {still:1,crossing:2,sliding:5}[k] : EACH), `wrong number of kind ${k}`);
  check(new Set(set.obstacles.map(o => o.name)).size === ALL && new Set(set.obstacles.map(o => o.line)).size === ALL, 'different names and lines');
}
{ const { OWNED, siblings } = require('./theme_rules.js'), file = process.argv[2]; try { const mine = (q => q.obstacles)(JSON.parse(fs.readFileSync(file, 'utf8'))), used = siblings(file, q => q.obstacles); for (const q of mine) { check(!OWNED.test(`${q.name} ${q.line}`), `${q.name}: that name belongs to someone else, make it a nod instead`); check(!used.names.has(q.name.toLowerCase()), `${q.name}: another set already has this name`); check(!used.lines.has(q.line), `${q.name}: another set already has this line`); } } catch (e) { check(false, e.message); } }
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
