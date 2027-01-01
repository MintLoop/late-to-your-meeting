// Checks Arcade's street pieces and measures how hard each one is.  Run: node tools/check_pieces.js [file]
const path = require('path'), P = require(path.resolve(process.argv[2] || path.join(__dirname, '../pieces.js'))), { pieceCost } = require('./piece_cost.js');
const BANDS = { 1: [0, 1.62], 2: [1.62, 2.4], 3: [2.4, 3.25], 4: [3.25, 5.5] };
let ok = true; const check = (pass, text) => { ok = ok && !!pass; if (!pass) console.log('FAIL  ' + text); return !!pass; };
if (check(Array.isArray(P) && P.length >= 24 && P.length <= 40, `24 to 40 pieces (${P.length})`) || P.length) {
  const cells = p => Array.from({ length: 40 }, (_, i) => { const s = i / 4 + 0.125, q = p.ice.find(([a, b]) => a <= s && s <= b); return q ? (q[2] === 'left' ? 'L' : 'R') : '.'; }).join('') + (p.vending !== undefined ? 'vvv' : '');
  P.forEach((p, i) => {
    const n = `${i} ${p.name}`;
    if (!check(typeof p.name === 'string' && p.name.length >= 3 && p.name.length <= 20 && [1, 2, 3, 4].includes(p.tier) && Array.isArray(p.ice), `${n}: needs a name of 3 to 20 letters, a tier of 1 to 4 and an ice list`)) return;
    if (!check(p.ice.length <= 3 && p.ice.every(q => q.length === 3 && q[0] >= 0.5 && q[1] <= 9.5 && q[1] - q[0] >= 1 && q[1] - q[0] <= 6 && ['left', 'right'].includes(q[2])), `${n}: up to 3 patches inside 0.5 to 9.5, each 1 to 6 m long, each with 'left' or 'right'`)) return;
    check(p.ice.every((q, k) => !k || q[0] - p.ice[k - 1][1] >= 1.5), `${n}: patches in order, at least 1.5 m apart`);
    check(p.vending === undefined || (p.vending >= 1 && p.vending <= 9 && p.ice.every(q => p.vending < q[0] - 1 || p.vending > q[1] + 1)), `${n}: the machine must stand 1 m clear of ice`);
    const c = pieceCost(p).cost, [lo, hi] = BANDS[p.tier], fits = Object.keys(BANDS).find(t => c >= BANDS[t][0] - 0.02 && c <= BANDS[t][1] + 0.02);
    check(c >= lo - 0.02 && c <= hi + 0.02, `${n}: the bots lose ${c} s here, which is ${fits ? 'tier ' + fits : 'too brutal'}, not tier ${p.tier} (${lo} to ${hi} s)`);
    P.slice(0, i).forEach(q => { if (Array.isArray(q.ice)) { const a = cells(p), b = cells(q); let d = Math.abs(a.length - b.length); for (let k = 0; k < Math.min(a.length, b.length); k++) d += a[k] !== b[k]; check(d >= 3, `${n}: almost the same as ${q.name}`); check(q.name !== p.name, `${n}: name used twice`); } });
  });
  const of = t => P.filter(p => p.tier === t).length;
  check(of(1) >= 4 && of(2) >= 6 && of(3) >= 6 && of(4) >= 4, `at least 4, 6, 6 and 4 pieces of tiers 1 to 4 (${[1, 2, 3, 4].map(of)})`);
  check(P.filter(p => p.vending !== undefined).length >= 4 && P.filter(p => p.vending !== undefined).length <= 8, '4 to 8 pieces with a vending machine');
  check(P.some(p => p.tier === 1 && !p.ice.length && p.vending === undefined) && P.some(p => p.tier === 1 && p.ice.length), 'tier 1 needs a piece without ice and one with');
}
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'}`); process.exit(ok ? 0 : 1);
