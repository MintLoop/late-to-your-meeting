// Puts everything Ben kept in the gallery into the game: reads skins/picks.json, writes kept.js.  Run: node tools/adopt.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const picks = read('skins/picks.json'), out = { outfits: [], bags: [], places: [], obstacles: [], errands: [] };
// Places that are a season: found only far into a run, in this order.
const SEASONS = { 'PLC-007': 1, 'PLC-008': 2, 'PLC-009': 3 };
const files = dir => fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter(f => /^[A-Z]{3}-\d{3}\.json$/.test(f)).sort() : [];
for (const dir of ['skins/candidates', 'places/candidates', 'obstacles/candidates', 'errands/candidates']) for (const f of files(dir)) {
  const id = f.slice(0, -5), set = read(`${dir}/${f}`), kept = list => list.filter(q => picks[`${id}/${q.name}`] === 'keep');
  if (set.skins) out.outfits.push(...kept(set.skins).map(q => ({ ...q, set: id, pack: set.name })));
  else if (set.bags) out.bags.push(...kept(set.bags).map(q => ({ ...q, set: id, pack: set.name })));
  else if (set.errands) out.errands.push(...kept(set.errands).map(e => require('./medals.js').measure(e)));
  else if (set.obstacles) out.obstacles.push(...kept(set.obstacles));
  else out.places.push(...kept([set]).map(q => ({ ...q, id, ...(SEASONS[id] ? { season: SEASONS[id] } : {}) })));
}
const lines = k => `  ${k}: [\n${out[k].map(q => '    ' + JSON.stringify(q)).join(',\n')}\n  ],`;
fs.writeFileSync(path.join(root, 'kept.js'), `// Made by tools/adopt.js from the gallery picks. Do not edit by hand.\nconst KEPT = {\n${Object.keys(out).map(lines).join('\n')}\n};\nif (typeof window !== 'undefined') window.KEPT = KEPT;\nif (typeof module !== 'undefined') module.exports = KEPT;\n`);
console.log(Object.keys(out).map(k => `${out[k].length} ${k}`).join(', '));
