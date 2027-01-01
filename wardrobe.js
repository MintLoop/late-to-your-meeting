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
  // Set by set, the cheapest set first, and cheapest first within a set. With this many, that is how you find anything.
  const least = {}; for (const e of all) least[e.item.set] = Math.min(least[e.item.set] ?? Infinity, e.price);
  return all.sort((a, b) => least[a.item.set] - least[b.item.set] || (a.item.set < b.item.set ? -1 : a.item.set > b.item.set ? 1 : a.price - b.price));
}
// Absurd luxury, for whoever keeps doubling. No skill check, no discount, no reason.
const suit = (name, line, price, o) => ({ id: 'luxury/' + name, kind: 'outfit', luxury: true, price, item: { ...Suits.DEFAULT, set: 'luxury', name, line, ...o, colors: { ...Suits.DEFAULT.colors, ...o.colors }, sound: { ...Suits.DEFAULT.sound, extra: o.extra } } });
const LUXURY = [
  suit('Gold Standard', 'Heavier than it looks. It looks heavy.', 1000000, { shape: 'loafer', shine: 100, pattern: 'pinstripe', charm: 'bell', extra: { from: 1760, to: 1760, volume: 0.05, length: 0.12, every: 2, wave: 'sine' }, colors: { shoe: '#e8b830', sole: '#8a6410', accent: '#fff2b0', trousers: '#2a2418', stripe: '#c89a28', glove: '#fff6d8', cuff: '#8a6410', bag: '#d8a828', trim: '#7a5810', buckle: '#fffbe0' } }),
  suit('Winter Diamond', 'Insured for more than the building.', 25000000, { shape: 'boot', shine: 100, pattern: 'stars', charm: 'star', extra: { from: 1300, to: 2300, volume: 0.05, length: 0.14, every: 1, wave: 'sine' }, colors: { shoe: '#dff4ff', sole: '#6fa8d8', accent: '#7fd8ff', trousers: '#5a7fb0', stripe: '#f4fcff', glove: '#ffffff', cuff: '#4a78b8', bag: '#c8ecff', trim: '#5f98cc', buckle: '#ffffff' } }),
  suit('The Chairman', 'He is never late. The meeting is early.', 300000000, { shape: 'oxford', shine: 100, pattern: 'waves', charm: 'daruma', extra: { from: 110, to: 82, volume: 0.09, length: 0.22, every: 1, wave: 'triangle' }, colors: { shoe: '#0c0a10', sole: '#c8a030', accent: '#c8a030', trousers: '#3a0e18', stripe: '#c8a030', glove: '#17131c', cuff: '#fff8e0', bag: '#1a0a10', trim: '#c8a030', buckle: '#ffe680' } }),
];
const LUXURY_BAGS = [
  { id: 'luxury/Bullion', kind: 'bag', luxury: true, price: 8000000, item: { set: 'luxury', name: 'Bullion', line: 'It swings once. Then it does not.', shape: 'box', charm: 'bell', colors: { bag: '#e8b830', trim: '#a87a18', buckle: '#fff2b0' } } },
  { id: 'luxury/Deed to Mount Fuji', kind: 'bag', luxury: true, price: 3776000000, item: { set: 'luxury', name: 'Deed to Mount Fuji', line: 'One million yen per metre. Parking not included.', shape: 'bundle', charm: 'fuji', colors: { bag: '#3f5fa8', trim: '#f7f7ff', buckle: '#d23b3b' } } },
];
const OUTFITS = [{ id: 'standard', kind: 'outfit', item: Suits.DEFAULT }, ...shelf(Kept.outfits, 'outfit'), ...LUXURY];
const BAGS = [{ id: 'standard', kind: 'bag', item: null }, ...shelf(Kept.bags, 'bag'), ...LUXURY_BAGS];
const ALL = [...OUTFITS, ...BAGS];
const done = (e, data) => Math.min((data.records || {})[e.feat] || 0, e.need);
const earned = (e, data) => !!e.signature && done(e, data) >= e.need;
const open = (e, data) => !e.price || (data.owned || []).includes(e.id) || earned(e, data);
// What was earned between two moments, whether or not it had been bought.
const news = (before, after) => ALL.filter(e => !earned(e, before) && earned(e, after));
const task = (e, data) => `${e.task}${e.need > 1 ? ` (best ${done(e, data)})` : ''}.`;
// The best thing this much money buys that you do not have yet, or undefined.
const dream = (yen, data) => ALL.filter(e => e.price && e.price <= yen && !open(e, data)).sort((a, b) => b.price - a.price)[0];
// A pack is everything still missing from one set, 25% off. Signature pieces are never in a pack.
const packs = (kind, data) => {
  const by = {}; for (const e of kind === 'bag' ? BAGS : OUTFITS) if (e.price && !e.signature && !e.luxury && !open(e, data)) (by[e.item.set] ??= []).push(e);
  return Object.entries(by).filter(([, l]) => l.length >= 3).map(([set, items]) => ({ id: 'pack/' + set, name: items[0].item.pack || set, items, full: items.reduce((n, e) => n + e.price, 0) })).map(p => ({ ...p, price: Math.round(p.full * 0.75 / 1000) * 1000 - 20 }));
};
// Where the next set starts, going round. Standard issue and the luxuries count as sets of their own.
const nextSet = (list, at) => { const set = e => e.item && e.item.set; let i = at; do i = (i + 1) % list.length; while (i !== at && set(list[i]) === set(list[at])); return i; };
// Raises come with cleared Fridays, over all runs. Each one adds 10% to what Work Week pays.
const RANKS = [[0, 'Trainee'], [1, 'Regular'], [3, 'Senior'], [6, 'Team Lead'], [10, 'Section Chief'], [16, 'Department Head'], [25, 'Seat by the Window']];
const rank = data => { let n = 0; RANKS.forEach(([need], i) => { if ((data.fridays || 0) >= need) n = i; }); return { level: n, title: RANKS[n][1], bonus: 1 + n * 0.1, next: RANKS[n + 1] ? RANKS[n + 1][0] - (data.fridays || 0) : 0 }; };
// What is worn, falling back to standard issue if it is not yours or no longer exists.
const worn = (kind, id, data) => { const list = kind === 'bag' ? BAGS : OUTFITS, e = list.find(q => q.id === id); return e && open(e, data) ? e : list[0]; };
const collections = new Map();
for (const e of ALL) {
  if (!e.price || e.luxury) continue;
  const key = e.item.set;
  if (!collections.has(key)) collections.set(key, []);
  collections.get(key).push(e);
}
function collection(e, data) {
  const key = e.item?.set, members = collections.get(key);
  if (!members) return null;
  const count = members.filter(q => open(q, data)).length, complete = count === members.length;
  return { key, count, total: members.length, complete, gold: complete && !!data.gold?.[key] };
}
function finish(e, data) {
  if (!data.gold?.[e.item?.set] || !collection(e, data)?.gold) return e.item;
  const gold = '#ffd23f';
  return { ...e.item, colors: { ...e.item.colors, accent: gold, sole: gold, stripe: gold, cuff: gold, trim: gold, buckle: gold } };
}
function goal(data) {
  if (!data.wish) return null;
  const entry = ALL.find(e => e.id === data.wish);
  if (!entry || open(entry, data)) return null;
  return { entry, remaining: Math.max(0, entry.price - data.yen) };
}
return { collection, finish, goal, OUTFITS, BAGS, SIGNATURE, open, earned, news, task, dream, packs, nextSet, rank, worn };
})();
if (typeof module !== 'undefined') module.exports = Wardrobe;
