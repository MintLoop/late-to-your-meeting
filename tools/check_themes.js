// Checks themes.js: format, readable ice and snow, and real variety.  Run: node tools/check_themes.js
const T = require('../themes.js'); let ok = true;
const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); };
const { lum, far, hex, themeRules } = require('./theme_rules.js');
check(Array.isArray(T) && T.length === 8, 'exactly 8 themes');
T.forEach((t, i) => {
  const n = `${i} ${t.name}: `;
  check(typeof t.name === 'string' && t.name.length <= 24, n + 'name up to 24 letters');
  if (!themeRules(t, n, check)) return;
  for (let k = 0; k < i; k++) if (hex(T[k].skyMid)) { const d = far(t.skyMid, T[k].skyMid) + far(t.skyLow, T[k].skyLow); check(d >= 60, `${n}sky too close to theme ${k} (${d.toFixed(0)}, needs 60)`); }
});
if (T[0]) check(T[0].skyTop === '#6d88e2' && T[0].pavement === '#82839a' && T[0].ice === '#262c4c' && T[0].snow === '#ccd5fb', 'theme 0 must stay exactly as given');
for (const i of [5, 6, 7]) if (T[i] && hex(T[i].skyTop)) check(lum(T[i].skyTop) < 0.08 && T[i].lit >= 0.4, `${i}: night needs a dark sky and lit of 0.4 or more`);
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
