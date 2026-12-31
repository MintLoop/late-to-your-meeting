// What every street colouring must satisfy, shared by check_themes.js and check_places.js.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const hex = v => /^#[0-9a-f]{6}$/i.test(v);
const colours = ['skyTop', 'skyMid', 'skyLow', 'fog', 'light', 'ground', 'sun', 'road', 'pavement', 'snow', 'ice', 'windows', 'office'];
const ranges = { fogNear: [4, 30], fogFar: [35, 140], lightPower: [0.35, 1.1], sunPower: [0, 0.6], lit: [0, 1], snowfall: [0, 3] };
// Returns false if the colours are too broken to compare with others.
function themeRules(t, n, check) {
  const broken = colours.filter(k => !hex(t[k]));
  check(!broken.length, n + 'not a 6-digit hex colour: ' + broken); if (broken.length) return false;
  check(Array.isArray(t.shine) && t.shine.length === 3 && t.shine.every(hex), n + 'shine needs 3 colours');
  check(Array.isArray(t.walls) && t.walls.length === 4 && t.walls.every(hex), n + 'walls needs 4 colours');
  for (const k in ranges) check(t[k] >= ranges[k][0] && t[k] <= ranges[k][1], `${n}${k} must be ${ranges[k].join(' to ')}`);
  const c = contrast(t.ice, t.pavement); check(c >= 2.2, `${n}ice against pavement contrast ${c.toFixed(2)}, needs 2.2`);
  check(lum(t.snow) > lum(t.pavement) * 1.4, n + 'snow must be clearly lighter than the pavement');
  check(far(t.fog, t.skyLow) < 90, n + 'fog should be close to skyLow, or the street ends in a visible wall');
  return true;
}
module.exports = { rgb, lum, contrast, far, hex, colours, ranges, themeRules };
