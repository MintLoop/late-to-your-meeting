// Checks lines.js: counts, length, repeats and tone.  Run: node tools/check_lines.js
const L = require('../lines.js'); let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); };
const need = { made: 10, madeLate: 5, late: 8, remote: 4, doubleLost: 4, warriorLost: 4, bonusWon: 4, bonusLost: 4, pto: 4, sleepOver: 6, ...(process.argv.includes('arcade') ? { arcade: 10, bonk: 5 } : L.arcade ? { arcade: 10, bonk: 5 } : {}) }, all = [];
for (const k in need) {
  check(Array.isArray(L[k]) && L[k].length === need[k], `${k} needs ${need[k]} lines, has ${L[k] && L[k].length}`);
  for (const s of L[k] || []) { all.push(s); check(typeof s === 'string' && s.length >= 4 && s.length <= 58, `${k}: 4 to 58 characters: "${s}" (${s.length})`); check(!/[!\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2014]/u.test(s), `${k}: no exclamation marks, emoji or long dashes: "${s}"`); check(!/\b(die|dead|death|kill|blood|fuck|shit|damn|hell)\b/i.test(s), `${k}: tone: "${s}"`); }
}
check(new Set(all.map(s => s.toLowerCase())).size === all.length, 'every line must be different');
check(L.remote && L.remote[0] === 'Please join remotely.', 'remote starts with "Please join remotely."');
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
