// The wardrobe and the shop: which outfits and bags exist, what they cost, or what you must do to earn them. No DOM.
// Most things are bought with yen. The two-offices set cannot be bought: perfect saves only.
const Wardrobe = (() => {
const node = typeof require !== 'undefined', Kept = node ? require('./kept.js') : window.KEPT, Suits = node ? require('./skins.js') : Skins;
const SETS = {
  'SKN-001': { from: 4980, grow: 1.28 }, 'SKN-002': { from: 2980, grow: 1.19 }, 'SKN-003': { per: 'perfects', first: 1 },
  bags: { from: 3980, grow: 1.22 }, other: { from: 6980, grow: 1.2 },
};
const FEATS = { perfects: ['perfect save', 'perfect saves'] };
const price = (from, grow, n) => Math.round((from + 20) * Math.pow(grow, n) / 1000) * 1000 - 20;      // shop prices: they all end in 980
const effort = (first, n) => Math.round(first * Math.pow(n + 1, 1.45));
function shelf(items, kind) {
  const seen = {};
  return items.map(item => {
    const set = kind === 'bag' ? 'bags' : item.set in SETS ? item.set : 'other', n = seen[set] = (seen[set] ?? -1) + 1, q = SETS[set], id = `${item.set}/${item.name}`;
    return q.per ? { id, kind, item, per: q.per, need: effort(q.first, n) } : { id, kind, item, price: price(q.from, q.grow, n) };
  });
}
const OUTFITS = [{ id: 'standard', kind: 'outfit', item: Suits.DEFAULT }, ...shelf(Kept.outfits, 'outfit')];
const BAGS = [{ id: 'standard', kind: 'bag', item: null }, ...shelf(Kept.bags, 'bag')];
const ALL = [...OUTFITS, ...BAGS];
const open = (e, data) => e.price ? (data.owned || []).includes(e.id) : !e.need || (data[e.per] || 0) >= e.need;
// What was earned (not bought) between two moments.
const news = (before, after) => ALL.filter(e => e.need && !open(e, before) && open(e, after));
const task = (e, data) => `Not for sale. ${e.need} ${FEATS[e.per][e.need === 1 ? 0 : 1]} (${Math.min(data[e.per] || 0, e.need)}/${e.need})`;
// The best thing this much money buys that you do not have yet, or undefined.
const dream = (yen, data) => ALL.filter(e => e.price && e.price <= yen && !open(e, data)).sort((a, b) => b.price - a.price)[0];
// What is worn, falling back to standard issue if it is not yours or no longer exists.
const worn = (kind, id, data) => { const list = kind === 'bag' ? BAGS : OUTFITS, e = list.find(q => q.id === id); return e && open(e, data) ? e : list[0]; };
return { OUTFITS, BAGS, open, news, task, dream, worn };
})();
if (typeof module !== 'undefined') module.exports = Wardrobe;
