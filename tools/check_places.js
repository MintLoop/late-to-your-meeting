// Checks one street: format, a clear and readable sidewalk, size, and that it is really a different place.
// Run: node tools/check_places.js places/candidates/PLC-001.json
const fs = require('fs'), path = require('path'), { hex, far, colours, ranges, themeRules } = require('./theme_rules.js'), THEMES = require('../themes.js');
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
const keys = (o, want, what) => check(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === [...want].sort().join(), `${what} needs exactly these fields: ${want.join(', ')}`);
const text = (s, max, what) => check(typeof s === 'string' && s.trim().length >= 2 && s.length <= max, `${what} must be 2 to ${max} characters: "${s}"`) &&
  check(!/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2013\u2014]/u.test(s) && !/\b(die|dead|death|kill|blood|fuck|shit|damn|hell|starbucks|mcdonald\w*|7-?eleven|lawson|familymart|uniqlo|muji|sony|toyota|jr)\b/i.test(s), `${what}: no exclamation marks, emoji, long dashes, swearing or real brands: "${s}"`);
const span = (v, lo, hi, what) => check(Array.isArray(v) && v.length === 2 && v[0] >= lo && v[1] <= hi && v[0] <= v[1], `${what} must be [low, high] within ${lo} to ${hi}`);
const boxes = (list, what, glow) => list.every((b, i) => {
  const n = `${what} box ${i}`;
  return keys(b, glow ? ['size', 'at', 'color', 'glow'] : ['size', 'at', 'color'], n) && check(hex(b.color), `${n}: color must be 6-digit hex`) && check(!glow || typeof b.glow === 'boolean', `${n}: glow must be true or false`) &&
    check([b.size, b.at].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) && b.size.every(v => v >= 0.02), `${n}: size and at need 3 numbers, sizes at least 0.02`);
});
const edges = b => [0, 1, 2].map(i => [b.at[i] - b.size[i] / 2, b.at[i] + b.size[i] / 2]);

const file = process.argv[2]; if (!file) { console.error('usage: node tools/check_places.js places/candidates/PLC-001.json'); process.exit(2); }
function run() {
  let p; try { p = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return check(false, e.message); }
  if (!keys(p, ['name', 'line', 'theme', 'keep', 'near', 'across', 'shops', 'props', 'landmark'], 'the place')) return;
  text(p.name, 24, 'name'); text(p.line, 58, 'line');
  if (!keys(p.theme, [...colours, ...Object.keys(ranges), 'shine', 'walls'], 'theme') || !themeRules(p.theme, 'theme: ', check)) return;
  for (const t of THEMES) { const d = far(p.theme.skyMid, t.skyMid) + far(p.theme.skyLow, t.skyLow); check(d >= 40, `theme: sky too close to ${t.name} (${d.toFixed(0)}, needs 40)`); }
  if (keys(p.keep, ['trees', 'poles', 'fence'], 'keep')) check(Object.values(p.keep).every(v => typeof v === 'boolean'), 'keep: true or false');
  if (keys(p.near, ['height', 'width'], 'near')) { span(p.near.height, 3, 30, 'near.height'); span(p.near.width, 3, 16, 'near.width'); }
  if (keys(p.across, ['height', 'width'], 'across')) { span(p.across.height, 2, 40, 'across.height'); span(p.across.width, 3, 24, 'across.width'); }
  if (check(Array.isArray(p.shops) && p.shops.length >= 2 && p.shops.length <= 4, '2 to 4 shops')) {
    p.shops.forEach((s, i) => { const n = `shop ${i}`; if (!keys(s, ['sign', 'board', 'text', 'wall', 'awning', 'window', 'goods', 'floors'], n)) return; text(s.sign, 10, n + ' sign');
      const good = check(['board', 'text', 'wall', 'awning', 'window'].every(k => hex(s[k])) && Array.isArray(s.goods) && s.goods.length >= 3 && s.goods.length <= 6 && s.goods.every(hex), `${n}: colours must be 6-digit hex, goods needs 3 to 6 of them`);
      if (good) check(far(s.board, s.text) >= 150, `${n}: text is hard to read on the board (${far(s.board, s.text).toFixed(0)}, needs 150)`);
      check(Number.isInteger(s.floors) && s.floors >= 1 && s.floors <= 5, `${n}: floors 1 to 5`); });
    check(new Set(p.shops.map(s => s.sign)).size === p.shops.length, 'every shop needs its own sign');
  }
  if (check(Array.isArray(p.props) && p.props.length >= 4 && p.props.length <= 8, '4 to 8 props')) {
    let total = 0;
    for (const q of p.props) {
      const n = `prop ${q && q.name}`; if (!keys(q, ['name', 'every', 'first', 'boxes'], n)) continue; text(q.name, 30, n);
      check(q.every >= 2 && q.every <= 40, `${n}: every must be 2 to 40 metres`); check(q.first >= 0 && q.first < q.every, `${n}: first must be 0 or more and less than every`);
      if (!check(Array.isArray(q.boxes) && q.boxes.length >= 1 && q.boxes.length <= 24, `${n}: 1 to 24 boxes`) || !boxes(q.boxes, n, true)) continue;
      total += q.boxes.length * Math.ceil(82 / q.every);
      q.boxes.forEach((b, i) => { const [x, y, z] = edges(b);
        check(!(x[0] < 1.55 && x[1] > -1.55 && y[0] < 2.7), `${n} box ${i}: in the way. Between x -1.55 and 1.55 nothing may be lower than 2.7 m`);
        check(x[0] >= -2.6 && x[1] <= 12, `${n} box ${i}: x must stay within -2.6 and 12 (buildings start at -1.95 and 14)`); check(y[0] >= -0.1 && y[1] <= 16, `${n} box ${i}: y must stay within 0 and 16`);
        check(z[0] >= -q.every / 2 - 0.01 && z[1] <= q.every / 2 + 0.01, `${n} box ${i}: longer than the gap to the next one`);
        check(!(x[0] < 6.4 && x[1] > 4 && y[0] < 2.2 && b.at[0] > 1.5), `${n} box ${i}: the taxi drives between x 4 and 6.4, keep that clear below 2.2 m`); });
    }
    check(total <= 700, `too many boxes on one street: ${total}, at most 700. Use fewer boxes or a larger "every"`);
    const all = p.props.filter(q => Array.isArray(q.boxes)).flatMap(q => q.boxes).filter(b => b.at && b.size);
    check(p.props.filter(q => Array.isArray(q.boxes) && q.boxes.length >= 4).length >= 3, 'at least 3 props need 4 or more boxes, so they read as real things');
    check(all.some(b => b.at[0] < 0), 'at least one prop on the building side (x below 0)'); check(all.some(b => b.at[0] > 1.5), 'at least one prop on the road side (x above 1.5)');
    check(all.some(b => b.at[1] - b.size[1] / 2 >= 2.7 && b.at[0] - b.size[0] / 2 < 1 && b.at[0] + b.size[0] / 2 > -1), 'at least one thing hanging over the sidewalk, 2.7 m or higher');
  }
  if (check(Array.isArray(p.landmark) && p.landmark.length >= 3 && p.landmark.length <= 30, 'landmark: 3 to 30 boxes') && boxes(p.landmark, 'landmark', false))
    p.landmark.forEach((b, i) => { const [x, y] = edges(b); check(x[0] >= -40 && x[1] <= 40 && y[1] <= 60 && b.size.every(v => v <= 60), `landmark box ${i}: x within -40 and 40, up to 60 m high`); });
}
run(); { const { OWNED, siblings } = require('./theme_rules.js'), file = process.argv[2]; try { const mine = (q => [q])(JSON.parse(fs.readFileSync(file, 'utf8'))), used = siblings(file, q => [q]); for (const q of mine) { check(!OWNED.test(`${q.name} ${q.line}`), `${q.name}: that name belongs to someone else, make it a nod instead`); check(!used.names.has(q.name.toLowerCase()), `${q.name}: another set already has this name`); check(!used.lines.has(q.line), `${q.name}: another set already has this line`); } } catch (e) { check(false, e.message); } }
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
