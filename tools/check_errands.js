// Checks a set of errands: format, room to play, and that the bots can finish.  Run: node tools/check_errands.js errands/candidates/ERR-001.json
const fs = require('fs'), path = require('path'), { times } = require('./medals.js'), OBSTACLES = require('../obstacles.js');
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
const TO = ['bus', 'tour', 'station', 'office', 'mart', 'cafe', 'home', 'restaurant', 'karaoke'], KINDS = ['still', 'crossing', 'sliding', 'stopping', 'works'];
const text = (s, lo, hi, what) => check(typeof s === 'string' && s.length >= lo && s.length <= hi && !/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2013\u2014]/u.test(s) && !/\b(die|dead|death|kill|blood|fuck|shit|damn|hell)\b/i.test(s), `${what} must be ${lo} to ${hi} characters, without exclamation marks, emoji, long dashes or swearing: "${s}"`);
function leg(l, n, last, dash) {
  if (!check(l && Number.isFinite(l.door) && [-1, 1].includes(l.side) && Array.isArray(l.ice), `${n}: needs door, side and ice`)) return;
  check(dash ? l.door >= 30 && l.door <= 50 : l.door >= 16 && l.door <= 36, `${n}: door at ${l.door} m, a ${dash ? 'dash is 30 to 50' : 'winding leg is 16 to 36'} m`);
  const end = last ? l.door + 1 : l.door - 5; let before = 3;
  for (const q of l.ice) { if (!check(Array.isArray(q) && q.length === 3 && ['left', 'right'].includes(q[2]) && q[1] - q[0] >= 1 && q[1] - q[0] <= 3, `${n}: ice is [start, end, 'left' or 'right'], 1 to 3 m long`)) return; check(q[0] >= 7 && q[0] - before >= 4 && q[1] <= end, `${n}: ice ${q[0]} to ${q[1]} must start at 7 m or later, 4 m after the last patch, and end by ${end} m`); before = q[1]; }
  const v = l.vending; if (v !== undefined) check(v >= 4 && v <= l.door - 5 && l.ice.every(([a, b]) => v < a - 1 || v > b + 1), `${n}: vending machine in the way or out of reach`);
  (l.obstacles || []).forEach((o, i, all) => {
    if (!check(Array.isArray(o) && KINDS.includes(o[0]) && [-1, 0, 1].includes(o[2]), `${n}: an obstacle is [kind, metres, lane -1, 0 or 1]`)) return; const [kind, s] = o;
    check(s >= 8 && s <= l.door - (kind === 'stopping' ? 13 : 6), `${n}: ${kind} at ${s} m must be 8 m in and ${kind === 'stopping' ? 13 : 6} m before the end`); check(l.ice.every(([a, b]) => s < a - 2 || s > b + 3.5), `${n}: ${kind} at ${s} m is too close to ice`);
    check(all.slice(0, i).every(p => Math.abs(p[1] - s) >= 7), `${n}: obstacles need 7 m between them`); check(v === undefined || Math.abs(v - s) >= 2.5, `${n}: ${kind} at ${s} m blocks the vending machine`);
  });
}
const file = process.argv[2]; let set = null; try { set = path.basename(file) === 'errands.js' ? { name: 'Built in', errands: require('../errands.js') } : JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { check(false, e.message); }
const built = file && path.basename(file) === 'errands.js', shapes = [];
if (set && check(Array.isArray(set.errands) && (built || set.errands.length === 12), 'exactly 12 errands')) {
  if (!built) text(set.name, 3, 24, 'set name'); const others = built ? [] : require('../errands.js');
  set.errands.forEach((e, i) => {
    const n = `${i} ${e && e.name}`; if (!check(e && /^[a-z0-9-]{3,40}$/.test(e.id) && TO.includes(e.to) && e.routes && e.routes.A && Object.keys(e.routes).every(k => 'AB'.includes(k)), `${n}: needs an id, a place to go to and routes A, or A and B`)) return;
    text(e.name, 3, 20, n + ' name'); text(e.from, 3, 14, n + ' from'); text(e.line, 4, 58, n + ' line'); check(Number.isInteger(e.look) ? e.look >= 0 && e.look <= 7 : built, `${n}: look is 0 to 7`);
    check([...set.errands.slice(0, i), ...others].every(o => o.id !== e.id && o.name !== e.name && o.line !== e.line), `${n}: id, name or line used before`);
    let fine = ok; for (const [k, r] of Object.entries(e.routes)) {
      const m = `${n} ${k}`; if (!check(['dash', 'winding'].includes(r.style) && Array.isArray(r.legs) && r.legs.length, `${m}: needs a style and legs`)) { fine = false; continue; }
      check(r.style === 'dash' ? r.legs.length === 1 : r.legs.length >= 2 && r.legs.length <= 4, `${m}: a dash has 1 leg, a winding route 2 to 4`); r.legs.forEach((l, q) => leg(l, `${m} leg ${q + 1}`, q === r.legs.length - 1, r.style === 'dash'));
      check(!r.legs.some((l, q) => q > 1 && l.side === r.legs[q - 1].side && l.side === r.legs[q - 2].side), `${m}: turns the same way three times in a row`);
      const shape = JSON.stringify(r.legs.map(l => [Math.round(l.door / 3), l.side, l.ice.map(q => Math.round(q[0] / 2)), (l.obstacles || []).map(o => o[0])])); check(!shapes.includes(shape), `${m}: almost the same as another route`); shapes.push(shape);
      if (ok || fine) try { check(times(e, k), `${m}: the bots cannot finish it`); } catch (x) { check(false, `${m}: ${x.message}`); }
    }
    if (e.routes.B) check(e.routes.A.style !== e.routes.B.style, `${n}: one version should be a dash and the other winding`);
  });
  const two = set.errands.filter(e => e.routes && e.routes.B).length, used = new Set(set.errands.map(e => e.to)).size, kinds = new Set(set.errands.flatMap(e => Object.values(e.routes || {}).flatMap(r => (r.legs || []).flatMap(l => (l.obstacles || []).map(o => o[0])))));
  if (!built) { check(two >= 5, `at least 5 errands with an A and a B (${two})`); check(used >= 6, `at least 6 different places to go to (${used})`); check(kinds.size === 5, 'use all five kinds of obstacle'); }
}
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
