// Checks a set of bags: format, readable colours and real variety.  Run: node tools/check_bags.js skins/candidates/BAG-001.json
const fs = require('fs'), Skins = require('../skins.js'), { hex, far } = require('./theme_rules.js');
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
const keys = (o, want, what) => check(o && typeof o === 'object' && Object.keys(o).sort().join() === [...want].sort().join(), `${what} needs exactly these fields: ${want.join(', ')}`);
const text = (s, max, what) => check(typeof s === 'string' && s.trim().length >= 3 && s.length <= max, `${what} must be 3 to ${max} characters: "${s}"`) &&
  check(!/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2013\u2014]/u.test(s) && !/\b(die|dead|death|kill|blood|fuck|shit|damn|hell|gucci|prada|samsonite|rimowa|louis|uniqlo|muji|nike|adidas|ikea|amazon)\b/i.test(s), `${what}: no exclamation marks, emoji, long dashes, swearing or real brands: "${s}"`);
const file = process.argv[2]; if (!file) { console.error('usage: node tools/check_bags.js skins/candidates/BAG-001.json'); process.exit(2); }
let set = null; try { set = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { check(false, e.message); }
if (set && keys(set, ['name', 'kind', 'bags'], 'the set')) {
  text(set.name, 24, 'set name'); check(set.kind === 'bags', 'kind must be "bags"');
  if (check(Array.isArray(set.bags) && set.bags.length >= 8 && set.bags.length <= 14, '8 to 14 bags')) {
    const cases = file.endsWith('BAG-022.json');
    const tiered = +(file.match(/BAG-(\d+)/) || [0, 0])[1] >= 10;
    if (tiered) { for (const t of Skins.TIERS) check(set.bags.filter(b => b.tier === t).length === 3, `exactly 3 of tier ${t} (${set.bags.filter(b => b.tier === t).length})`); for (const b of set.bags) { check(b.charm === null || Skins.CHARMS.includes(b.charm), `${b.name}: charm must be null or one of ${Skins.CHARMS.join(', ')}`); check(['high', 'extra'].includes(b.tier) === (b.charm !== null), `${b.name}: high and extra bags have a charm, low and medium ones do not`); } }
    const good = set.bags.filter((b, i) => {
      const n = `${i} ${b && b.name}`; if (!keys(b, ['name', 'line', 'shape', 'colors', ...(cases ? ['detail'] : []), ...(tiered ? ['tier', 'charm'] : [])], n) || !keys(b.colors, ['bag', 'trim', 'buckle'], n + ' colors')) return false;
      text(b.name, 20, n + ' name'); text(b.line, 58, n + ' line'); const c = b.colors;
      if (!check(Object.values(c).every(hex), `${n}: colours must be 6-digit hex`) || !check(Skins.BAG_SHAPES.includes(b.shape), `${n}: shape must be one of ${Skins.BAG_SHAPES.join(', ')}`)) return false;
      check(far(c.bag, c.trim) >= 35, `${n}: bag and trim are too alike (${far(c.bag, c.trim).toFixed(0)}, needs 35)`); check(far(c.bag, c.buckle) >= 60, `${n}: bag and buckle are too alike (${far(c.bag, c.buckle).toFixed(0)}, needs 60)`);
      return true;
    });
    if (cases) {
      check(good.every(b => b.shape === 'briefcase'), 'briefcases only');
      for (const detail of 'straps corners envelope racing check pocket ribs lock studs sash tiles sunrise'.split(' '))
        check(good.some(b => b.detail === detail), 'missing detail ' + detail);
    } else {
      for (const s of Skins.BAG_SHAPES) check(good.some(b => b.shape === s), `no ${s} yet: use every shape at least once`);
      for (const s of Skins.BAG_SHAPES) check(good.filter(b => b.shape === s).length <= 3, `at most 3 of one shape: ${s}`);
    }
    good.forEach((a, i) => { for (const b of good.slice(0, i)) { check(a.name.toLowerCase() !== b.name.toLowerCase() && a.line !== b.line, `${a.name}: same name or line as ${b.name}`); const d = far(a.colors.bag, b.colors.bag); check(a.shape !== b.shape || d >= 60, `${a.name}: looks too much like ${b.name} (${d.toFixed(0)}, needs 60)`); } });
  }
}
{ const { OWNED, siblings } = require('./theme_rules.js'), file = process.argv[2]; try { const mine = (q => q.bags)(JSON.parse(fs.readFileSync(file, 'utf8'))), used = siblings(file, q => q.bags); for (const q of mine) { check(!OWNED.test(`${q.name} ${q.line}`), `${q.name}: that name belongs to someone else, make it a nod instead`); check(!used.names.has(q.name.toLowerCase()), `${q.name}: another set already has this name`); check(!used.lines.has(q.line), `${q.name}: another set already has this line`); } } catch (e) { check(false, e.message); } }
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
