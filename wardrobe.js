// The wardrobe: which outfits and bags exist, and what you have to do to earn each one. Plain rules, no DOM.
// Each set is earned by one thing you do, over all your runs together. The first of a set comes almost at once.
const Wardrobe = (() => {
const node = typeof require !== 'undefined', Kept = node ? require('./kept.js') : window.KEPT, Suits = node ? require('./skins.js') : Skins;
// per: the feat that counts. first: how many for the first item. Later ones cost more and more.
const SETS = {
  'SKN-001': { per: 'corners', first: 4 }, 'SKN-002': { per: 'meetings', first: 2 }, 'SKN-003': { per: 'perfects', first: 1 },
  bags: { per: 'closes', first: 2 }, other: { per: 'corners', first: 10 },
};
const FEATS = { corners: ['corner turned in Arcade', 'corners turned in Arcade'], meetings: ['meeting made in Work Week', 'meetings made in Work Week'], perfects: ['perfect save', 'perfect saves'], closes: ['close call with an obstacle', 'close calls with obstacles'] };
const cost = (first, n) => Math.round(first * Math.pow(n + 1, 1.45));
function shelf(items, kind) {
  const seen = {};
  return items.map(item => { const set = kind === 'bag' ? 'bags' : item.set in SETS ? item.set : 'other', n = seen[set] = (seen[set] ?? -1) + 1; return { id: `${item.set}/${item.name}`, kind, item, per: SETS[set].per, need: cost(SETS[set].first, n) }; });
}
const OUTFITS = [{ id: 'standard', kind: 'outfit', item: Suits.DEFAULT, need: 0 }, ...shelf(Kept.outfits, 'outfit')];
const BAGS = [{ id: 'standard', kind: 'bag', item: null, need: 0 }, ...shelf(Kept.bags, 'bag')];
const ALL = [...OUTFITS, ...BAGS];
const open = (entry, feats) => !entry.need || (feats[entry.per] || 0) >= entry.need;
// What became available between two moments.
const news = (before, after) => ALL.filter(e => e.need && !open(e, before) && open(e, after));
const task = (e, feats) => `${e.need} ${FEATS[e.per][e.need === 1 ? 0 : 1]} (${Math.min(feats[e.per] || 0, e.need)}/${e.need})`;
// What is worn, falling back to standard issue if it was never earned or no longer exists.
const worn = (kind, id, feats) => { const list = kind === 'bag' ? BAGS : OUTFITS, e = list.find(q => q.id === id); return e && open(e, feats) ? e : list[0]; };
return { OUTFITS, BAGS, open, news, task, worn, cost };
})();
if (typeof module !== 'undefined') module.exports = Wardrobe;
