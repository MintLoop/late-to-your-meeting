// Checks a set of skins: format, readable shapes, usable sounds and real variety.
// Run: node tools/check_skins.js skins/candidates/SKN-001.json [more sets]     Several sets are also compared with each other.
const fs = require('fs'), path = require('path'), Skins = require('../skins.js');
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const isHex = v => /^#[0-9a-f]{6}$/i.test(v), D = Skins.DEFAULT, R = Skins.RANGES;
const text = (s, max, what) => check(typeof s === 'string' && s.trim().length >= 3 && s.length <= max, `${what} must be 3 to ${max} characters: "${s}" (${s && s.length})`) &&
  check(!/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2013\u2014]/u.test(s), `${what}: no exclamation marks, emoji or long dashes: "${s}"`) &&
  check(!/\b(die|dead|death|kill|blood|fuck|shit|damn|hell|nike|adidas|crocs|gucci|prada|puma|reebok|converse|vans|timberland|ugg|birkenstock|patagonia|starbucks|uniqlo|muji)\b/i.test(s), `${what}: no swearing, injury or real brands: "${s}"`);
const keys = (o, want, what) => check(o && typeof o === 'object' && Object.keys(o).sort().join() === [...want].sort().join(), `${what} needs exactly these fields: ${want.join(', ')}`);
const numbers = (o, ranges, what) => { let good = true; for (const k in ranges) good = check(typeof o[k] === 'number' && o[k] >= ranges[k][0] && o[k] <= ranges[k][1], `${what}.${k} must be ${ranges[k].join(' to ')}, is ${o[k]}`) && good; return good; };
// How different two skins look. Shoes and trousers fill the screen, so they count most; another shape counts as a colour step.
const look = (a, b) => far(a.colors.shoe, b.colors.shoe) + far(a.colors.trousers, b.colors.trousers) + 0.5 * far(a.colors.bag, b.colors.bag) + 0.3 * far(a.colors.accent, b.colors.accent) + (a.shape === b.shape ? 0 : 60) + (a.pattern === b.pattern ? 0 : 25);
const octaves = (a, b) => Math.abs(Math.log2(a / b));
const heard = (a, b) => { const x = a.sound, y = b.sound, e = x.extra, f = y.extra; return octaves(x.step.pitch, y.step.pitch) + Math.abs(x.step.length - y.step.length) * 8 + (!e !== !f ? 0.6 : e ? octaves(e.from, f.from) + octaves(e.to, f.to) + (e.wave === f.wave ? 0 : 0.3) : 0); };

const all = [], files = process.argv.slice(2);
if (!files.length) { console.error('usage: node tools/check_skins.js skins/candidates/SKN-001.json'); process.exit(2); }
for (const file of files) {
  let set; try { set = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { check(false, `${file}: ${e.message}`); continue; }
  const id = path.basename(file, '.json');
  if (!keys(set, ['name', 'kind', 'skins'], id)) continue;
  text(set.name, 24, id + ' name'); check(['variety', 'colours', 'pairs'].includes(set.kind), `${id}: kind must be variety, colours or pairs`);
  if (!check(Array.isArray(set.skins) && set.skins.length >= 8 && set.skins.length <= 12, `${id} needs 8 to 12 skins`)) continue;
  const good = [];
  set.skins.forEach((s, i) => {
    const n = `${id} ${i} ${s && s.name}`, tiered = +id.slice(4) >= 10, want = Object.keys(D).concat(set.kind === 'pairs' ? ['pair', 'office'] : [], tiered ? ['tier', 'charm'] : []);
    if (!keys(s, want, n)) return;
    if (tiered) {
      const dressed = s.pattern !== 'plain', charmed = s.charm !== null, own = s.sound && s.sound.extra;
      check(Skins.TIERS.includes(s.tier), `${n}: tier must be one of ${Skins.TIERS.join(', ')}`); check(s.charm === null || Skins.CHARMS.includes(s.charm), `${n}: charm must be null or one of ${Skins.CHARMS.join(', ')}`);
      if (s.tier === 'low') check(!charmed, `${n}: a low piece has no charm`); if (s.tier === 'medium') check((dressed || s.shape !== 'oxford') && !charmed, `${n}: a medium piece has a pattern or another shoe shape, and no charm`);
      if (s.tier === 'high') check(dressed && own, `${n}: a high piece has a pattern and an extra sound`); if (s.tier === 'extra') check(dressed && own && charmed, `${n}: an extra piece has a pattern, an extra sound and a charm`);
    }
    text(s.name, 20, n + ' name'); text(s.line, 58, n + ' line');
    const a = check(Skins.SHAPES.includes(s.shape), `${n}: shape must be one of ${Skins.SHAPES.join(', ')}`), b = check(Skins.PATTERNS.includes(s.pattern), `${n}: pattern must be one of ${Skins.PATTERNS.join(', ')}`);
    check(typeof s.shine === 'number' && s.shine >= 0 && s.shine <= 100, `${n}: shine must be 0 to 100`);
    if (!keys(s.colors, Object.keys(D.colors), n + ' colors')) return;
    const bad = Object.keys(s.colors).filter(k => !isHex(s.colors[k])); if (!check(!bad.length, `${n}: not a 6-digit hex colour: ${bad}`)) return;
    const c = s.colors, apart = (p, q, d) => check(far(c[p], c[q]) >= d, `${n}: ${p} and ${q} are too alike (${far(c[p], c[q]).toFixed(0)}, needs ${d})`);
    apart('shoe', 'trousers', 45); apart('shoe', 'sole', 40); apart('glove', 'cuff', 60); apart('bag', 'trim', 20);
    if (s.shape !== 'oxford') apart('shoe', 'accent', 45);
    if (s.pattern !== 'plain') apart('trousers', 'stripe', 35);
    if (!keys(s.sound, ['step', 'ice', 'extra'], n + ' sound') || !keys(s.sound.step, Object.keys(R.step), n + ' step') || !keys(s.sound.ice, Object.keys(R.ice), n + ' ice')) return;
    let snd = numbers(s.sound.step, R.step, n + ' step') & numbers(s.sound.ice, R.ice, n + ' ice');
    if (snd) check(s.sound.ice.pitch >= s.sound.step.pitch * 1.8, `${n}: ice pitch must be at least 1.8 times the step pitch, so you hear when you are on ice`);
    const x = s.sound.extra;
    if (x !== null) snd &= keys(x, [...Object.keys(R.extra), 'wave'], n + ' extra') && numbers(x, R.extra, n + ' extra') && check(Number.isInteger(x.every), `${n}: every must be a whole number`) && check(Skins.WAVES.includes(x.wave), `${n}: wave must be one of ${Skins.WAVES.join(', ')}`);
    if (set.kind === 'colours') { check(s.shape === 'oxford', `${n}: a colour set keeps the oxford shape`); check(JSON.stringify(s.sound) === JSON.stringify(D.sound), `${n}: a colour set keeps the standard sound exactly`); }
    if (a && b && snd) good.push({ ...s, id: n, kind: set.kind });
  });
  if (set.kind !== 'colours') {
    for (const shape of Skins.SHAPES) check(good.filter(s => s.shape === shape).length <= 3, `${id}: at most 3 skins may use the ${shape} shape`);
    check(new Set(good.map(s => s.shape)).size >= 5, `${id}: use at least 5 different shapes`);
    check(good.filter(s => s.sound.extra).length >= 4, `${id}: at least 4 skins need an extra sound`);
    check(good.filter(s => !s.sound.extra).length >= 2, `${id}: at least 2 skins should have no extra sound`);
  }
  if (set.kind === 'variety' && +id.slice(4) >= 10) for (const [t, k] of [['low', /^SKN-03[345]$/.test(id)?3:2], ['medium', 3], ['high', 3], ['extra', /^SKN-03[345]$/.test(id)?3:2]]) check(set.skins.filter(s => s.tier === t).length === k, `${id}: exactly ${k} of tier ${t} (${set.skins.filter(s => s.tier === t).length})`);
  if (set.kind === 'colours' && +id.slice(4) >= 10) check(set.skins.every(s => s.tier === 'low' || s.tier === 'medium'), `${id}: colour sets are tier low, or medium with a pattern`);
  if (set.kind === 'pairs') {
    const p = {}; for (const s of good) { text(s.pair, 24, s.id + ' pair'); (p[s.pair] = p[s.pair] || []).push(s.office); }
    for (const k in p) check(p[k].sort().join() === 'Japan,US', `${id}: pair "${k}" needs exactly one skin with office "Japan" and one with "US"`);
  }
  all.push(...good);
}
all.forEach((a, i) => {
  check(look(a, D) >= 70, `${a.id}: looks too much like the standard skin (${look(a, D).toFixed(0)}, needs 70)`);
  for (const b of all.slice(0, i)) {
    check(a.name.toLowerCase() !== b.name.toLowerCase(), `${a.id}: same name as ${b.id}`);
    check(look(a, b) >= 70, `${a.id}: looks too much like ${b.id} (${look(a, b).toFixed(0)}, needs 70)`);
    if (a.kind !== 'colours' && b.kind !== 'colours' && a.tier !== 'low' && b.tier !== 'low') check(heard(a, b) >= 0.35, `${a.id}: sounds too much like ${b.id} (${heard(a, b).toFixed(2)}, needs 0.35)`);
  }
});
{ const { OWNED, siblings } = require('./theme_rules.js'), file = process.argv[2]; try { const mine = (q => q.skins)(JSON.parse(fs.readFileSync(file, 'utf8'))), used = siblings(file, q => q.skins); for (const q of mine) { check(!OWNED.test(`${q.name} ${q.line}`), `${q.name}: that name belongs to someone else, make it a nod instead`); check(!used.names.has(q.name.toLowerCase()), `${q.name}: another set already has this name`); check(!used.lines.has(q.line), `${q.name}: another set already has this line`); } } catch (e) { check(false, e.message); } }
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
