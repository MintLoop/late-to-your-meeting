// Checks themes.js: format, readable ice and snow, and real variety.  Run: node tools/check_themes.js
const T = require('../themes.js'); let ok = true;
const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const colours = ['skyTop', 'skyMid', 'skyLow', 'fog', 'light', 'ground', 'sun', 'road', 'pavement', 'snow', 'ice', 'windows', 'office'], hex = v => /^#[0-9a-f]{6}$/i.test(v);
const ranges = { fogNear: [4, 30], fogFar: [35, 140], lightPower: [0.35, 1.1], sunPower: [0, 0.6], lit: [0, 1], snowfall: [0, 3] };
check(Array.isArray(T) && T.length === 8, 'exactly 8 themes');
T.forEach((t, i) => {
  const n = `${i} ${t.name}: `, broken = colours.filter(k => !hex(t[k]));
  check(typeof t.name === 'string' && t.name.length <= 24, n + 'name up to 24 letters');
  check(!broken.length, n + 'not a 6-digit hex colour: ' + broken); if (broken.length) return;
  check(Array.isArray(t.shine) && t.shine.length === 3 && t.shine.every(hex), n + 'shine needs 3 colours');
  check(Array.isArray(t.walls) && t.walls.length === 4 && t.walls.every(hex), n + 'walls needs 4 colours');
  for (const k in ranges) check(t[k] >= ranges[k][0] && t[k] <= ranges[k][1], `${n}${k} must be ${ranges[k].join(' to ')}`);
  const c = contrast(t.ice, t.pavement); check(c >= 2.2, `${n}ice against pavement contrast ${c.toFixed(2)}, needs 2.2`);
  check(lum(t.snow) > lum(t.pavement) * 1.4, n + 'snow must be clearly lighter than the pavement');
  check(far(t.fog, t.skyLow) < 90, n + 'fog should be close to skyLow, or the street ends in a visible wall');
  for (let k = 0; k < i; k++) if (hex(T[k].skyMid)) { const d = far(t.skyMid, T[k].skyMid) + far(t.skyLow, T[k].skyLow); check(d >= 60, `${n}sky too close to theme ${k} (${d.toFixed(0)}, needs 60)`); }
});
if (T[0]) check(T[0].skyTop === '#6d88e2' && T[0].pavement === '#82839a' && T[0].ice === '#262c4c' && T[0].snow === '#ccd5fb', 'theme 0 must stay exactly as given');
for (const i of [5, 6, 7]) if (T[i] && hex(T[i].skyTop)) check(lum(T[i].skyTop) < 0.08 && T[i].lit >= 0.4, `${i}: night needs a dark sky and lit of 0.4 or more`);
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
