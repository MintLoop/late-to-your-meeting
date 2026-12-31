// The wardrobe and the shop: which outfits and bags exist, what they cost, and which can be earned instead. No DOM.
//   ordinary   bought with yen
//   signature  hand picked. Pass its skill check and it is yours for nothing, or pay 5 to 10 times what an ordinary one costs
const Wardrobe = (() => {
const node = typeof require !== 'undefined', Kept = node ? require('./kept.js') : window.KEPT, Suits = node ? require('./skins.js') : Skins;
const SETS = { 'SKN-001': { from: 5980, grow: 1.25 }, 'SKN-002': { from: 2980, grow: 1.2 }, 'SKN-003': { from: 3980, grow: 1.16 }, bags: { from: 3980, grow: 1.16 }, other: { from: 5980, grow: 1.15 } };
// `feat` counts within one run (Feats in modes.js).
const SIGNATURE = {
  'SKN-003/Paper Jam': { feat: 'bonks', need: 5, price: 34980, task: 'Run into the snowbank 5 times in one Arcade run' },
  'SKN-001/Restroom Slippers': { feat: 'closes', need: 5, price: 39980, task: '5 close calls in one run' },
  'SKN-002/Snow Festival': { feat: 'clean', need: 12, price: 39980, task: 'Cross 12 patches of ice in a row without a skid' },
  'SKN-001/The Wrong Rack': { feat: 'sweeps', need: 6, price: 44980, task: 'Take 6 corners in a row at a run' },
  'SKN-001/Hot Spring Return': { feat: 'perfects', need: 4, price: 44980, task: '4 perfect saves in one run' },
  "SKN-001/Grandpa's Boots": { feat: 'steady', need: 12, price: 49980, task: '12 corners in a row without a fall' },
  'SKN-001/Casual Friday': { feat: 'tidy', need: 1, price: 54980, task: 'Clear a whole work week without a fall' },
  'SKN-002/Cherry Blossom': { feat: 'corners', need: 24, price: 59980, task: 'Reach corner 24 in Arcade' },
  'SKN-002/Last Train': { feat: 'doubles', need: 1, price: 64980, task: 'Win a Double Overtime' },
  'SKN-003/Hoodie Vote': { feat: 'weeks', need: 3, price: 69980, task: 'Clear 3 work weeks in one run' },
};
const price = (from, grow, n) => Math.round((from + 20) * Math.pow(grow, n) / 1000) * 1000 - 20;      // shop prices: they all end in 980
// Newer pieces say how special they are, and cost accordingly. Within a tier the price climbs a little from piece to piece.
const TIER = { low: [1980, 2980, 3980], medium: [5980, 7980, 9980], high: [14980, 19980, 24980], extra: [39980, 49980, 64980] };
function shelf(items, kind) {
  const seen = {};
  const all = items.map(item => {
    const id = `${item.set}/${item.name}`; if (SIGNATURE[id]) return { id, kind, item, signature: true, ...SIGNATURE[id] };
    if (TIER[item.tier]) { const n = seen[item.tier] = (seen[item.tier] ?? -1) + 1; return { id, kind, item, price: TIER[item.tier][n % 3] }; }
    const set = kind === 'bag' ? 'bags' : item.set in SETS ? item.set : 'other', n = seen[set] = (seen[set] ?? -1) + 1;
    return { id, kind, item, price: price(SETS[set].from, SETS[set].grow, n) };
  });
  return all.sort((a, b) => a.price - b.price);              // cheapest first, so the special ones wait at the end
}
const OUTFITS = [{ id: 'standard', kind: 'outfit', item: Suits.DEFAULT }, ...shelf(Kept.outfits, 'outfit')];
const BAGS = [{ id: 'standard', kind: 'bag', item: null }, ...shelf(Kept.bags, 'bag')];
const ALL = [...OUTFITS, ...BAGS];
const done = (e, data) => Math.min((data.records || {})[e.feat] || 0, e.need);
const earned = (e, data) => !!e.signature && done(e, data) >= e.need;
const open = (e, data) => !e.price || (data.owned || []).includes(e.id) || earned(e, data);
// What was earned between two moments, whether or not it had been bought.
const news = (before, after) => ALL.filter(e => !earned(e, before) && earned(e, after));
const task = (e, data) => `${e.task}${e.need > 1 ? ` (best ${done(e, data)})` : ''}.`;
// The best thing this much money buys that you do not have yet, or undefined.
const dream = (yen, data) => ALL.filter(e => e.price && e.price <= yen && !open(e, data)).sort((a, b) => b.price - a.price)[0];
// What is worn, falling back to standard issue if it is not yours or no longer exists.
const worn = (kind, id, data) => { const list = kind === 'bag' ? BAGS : OUTFITS, e = list.find(q => q.id === id); return e && open(e, data) ? e : list[0]; };
return { OUTFITS, BAGS, SIGNATURE, open, earned, news, task, dream, worn };
})();
if (typeof module !== 'undefined') module.exports = Wardrobe;
