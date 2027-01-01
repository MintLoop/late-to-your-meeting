// The three game modes, one test or more per rule in docs/V2_DECISIONS.md ("Addendum: three game modes").
// Written from the rules, not from modes.js.  Run: node --test tools/test_modes.js
const test = require('node:test'), assert = require('node:assert/strict');
const { MODE_CONFIG, meetingPoints, Weekend, Classic, Sleep, Save, street } = require('../modes.js');
const { WEEK } = require('../sim.js');

// A finished commute can be faked: the state it ended in, plus what the sim carried out.
const win = () => ({ state: 'WIN', carry: { hp: 80, sp: 50, spare: 30 } });
const late = () => ({ state: 'LATE', carry: { hp: 60, sp: 40, spare: 0 } });
const remote = () => ({ state: 'REMOTE', carry: { hp: 0, sp: 0, spare: 0 } });

// Clear one whole Monday-to-Friday week, one door at a time.
const clearWeek = w => { for (let d = 0; d < WEEK.length; d++) w.finish(win()); return w; };

// localStorage stand-ins: one that works, and ones that are broken.
const memoryStore = () => {
  const map = new Map();
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, v) };
};
const brokenStore = {
  getItem() { throw new Error('storage is off'); },
  setItem() { throw new Error('storage is off'); },
};

test('weekend: the first week pays 100 per meeting, and a failed first week keeps the meetings already made', () => {
  const one = new Weekend();
  one.finish(win());
  one.finish(late());
  assert.equal(one.score, 100);                       // one meeting made, one missed
  const w = new Weekend();
  for (let d = 0; d < 3; d++) w.finish(win());
  w.finish(late());
  assert.equal(w.score, 300);                         // Monday to Wednesday stand
  assert.ok(w.over);
  const full = new Weekend();
  clearWeek(full);
  assert.equal(full.score, 500);                      // clearing Friday
  assert.equal(full.phase, 'friday');
  assert.equal(full.fridays, 1);
});

test('weekend: Double Overtime from 500 pays 1750 on a clear and 0 on a fail', () => {
  const w = new Weekend();
  clearWeek(w);
  assert.equal(w.score, 500);
  // The Friday screen shows the payout and the amount at risk before the player picks.
  assert.equal(w.offers.double.win, 1750);
  assert.equal(w.offers.double.lose, 0);
  assert.equal(w.offers.double.risk, 500);
  assert.equal(w.choose('double'), true);
  clearWeek(w);
  assert.equal(w.score, 1750);                        // twice the stake plus the week's points at the second week's rate
  assert.equal(w.phase, 'friday');
  assert.equal(w.fridays, 2);

  // Fail on any day of the overtime week and the run pays zero.
  for (const failOn of [1, 3, 5]) {
    const f = new Weekend();
    clearWeek(f);
    f.choose('double');
    for (let d = 0; d < failOn - 1; d++) f.finish(win());
    f.finish(late());
    assert.equal(f.score, 0, `failing on day ${failOn} of the overtime week must pay zero`);
    assert.ok(f.over);
  }
});

test('weekend: Weekend Warrior from 500 with the restaurant pays 1350 on a clear and 250 on a failed workweek', () => {
  const w = new Weekend();
  clearWeek(w);
  assert.equal(w.choose('restaurant'), true);
  assert.equal(w.phase, 'bonus');
  w.finish(win());                                    // the bonus route, cleared
  assert.equal(w.phase, 'commute');
  assert.equal(w.day, 0);                             // ...and Monday again
  clearWeek(w);
  assert.equal(w.score, 1350);                        // 500 locked + 750 earned + 100 bonus
  assert.equal(w.fridays, 2);

  const f = new Weekend();                            // the same, but the workweek fails
  clearWeek(f); f.choose('restaurant'); f.finish(win());
  for (let d = 0; d < 3; d++) f.finish(win());
  f.finish(late());
  assert.equal(f.score, 250);                         // a failed workweek costs half of the locked score
  assert.ok(f.over);

  const h = new Weekend();                            // the penalty is on the locked score, whatever its size
  clearWeek(h); h.choose('restaurant'); h.finish(win()); clearWeek(h);
  for (const pick of ['restaurant', 'karaoke']) { assert.equal(h.offers[pick].lose, 675); assert.equal(h.offers[pick].risk, 675); }
  h.choose('karaoke'); h.finish(late()); h.finish(late());
  assert.equal(h.score, 675);

  const g = new Weekend();                            // karaoke is the harder route, larger bonus
  assert.ok(g.offers.karaoke.win > g.offers.restaurant.win);
});

test('weekend: a failed bonus route pays no bonus and still starts Monday', () => {
  const w = new Weekend();
  clearWeek(w);
  w.choose('restaurant');
  assert.equal(w.phase, 'bonus');
  w.finish(late());                                   // out of time on the way to the restaurant
  assert.ok(!w.over);                                 // the run is not over
  assert.equal(w.phase, 'commute');
  assert.equal(w.day, 0);                             // Monday again
  clearWeek(w);
  assert.equal(w.score, 1250);                        // 500 + 750, and no restaurant bonus
});

test('weekend: a second cleared Friday offers all three choices again, and they stake the new total', () => {
  const w = new Weekend();
  clearWeek(w);
  w.choose('restaurant');
  w.finish(win());                                    // bonus route cleared
  clearWeek(w);
  assert.equal(w.score, 1350);
  assert.equal(w.phase, 'friday');
  assert.equal(w.fridays, 2);

  const offers = w.offers;
  for (const pick of ['pto', 'double', 'restaurant', 'karaoke']) {
    assert.ok(offers[pick], `${pick} is offered again`);
    assert.ok(Number.isFinite(offers[pick].win) && Number.isFinite(offers[pick].lose) && Number.isFinite(offers[pick].risk));
  }
  assert.equal(offers.pto.win, 1350);
  assert.equal(offers.double.risk, 1350);             // the stake is the new total, not the old one
  assert.equal(offers.double.win, 3700);

  assert.equal(w.choose('double'), true);
  clearWeek(w);
  assert.equal(w.score, 3700);                        // twice 1350 plus the third week's 1000
  assert.equal(w.fridays, 3);
});

test('weekend: a Friday cannot pay twice', () => {
  const w = new Weekend();
  clearWeek(w);
  assert.equal(w.score, 500);
  w.finish(win());                                    // the same Friday, again
  w.finish(late());
  assert.equal(w.score, 500);                         // nothing pays out twice
  assert.equal(w.fridays, 1);
  assert.equal(w.phase, 'friday');
  assert.equal(w.choose('pto'), true);
  assert.equal(w.choose('pto'), false);               // the screen is gone
  assert.equal(w.choose('double'), false);
  assert.equal(w.choose('restaurant'), false);
  assert.equal(w.score, 500);
  assert.ok(w.over);
  w.finish(win());
  assert.equal(w.score, 500);
});

test('save: a posted best never goes down, and a lost wager cannot erase it', () => {
  const save = new Save(memoryStore());
  assert.equal(save.post('weekend', 1500), true);
  assert.equal(save.data.best.weekend, 1500);
  assert.equal(save.post('weekend', 2000), true);
  assert.equal(save.post('weekend', 1000), false);    // a worse score is not a new best
  assert.equal(save.data.best.weekend, 2000);
  assert.equal(save.post('weekend', 2000), false);    // equal is not better
  assert.equal(save.post('classic', 3), true);        // each mode keeps its own best
  assert.equal(save.data.best.classic, 3);

  // A weekend that loses the Double Overtime wager pays zero; the posted best stands.
  const w = new Weekend();
  clearWeek(w);
  w.choose('double');
  w.finish(late());
  assert.equal(w.score, 0);
  assert.equal(save.post('weekend', w.score), false);
  assert.equal(save.data.best.weekend, 2000);

  // The best survives a reload from the same store.
  const store = memoryStore();
  const s2 = new Save(store);
  s2.post('weekend', 1500);
  assert.equal(new Save(store).data.best.weekend, 1500);
});

test('classic: one per meeting, ends on LATE and on REMOTE, and the streak is the score', () => {
  const routes = [{ name: 'Office', clock: 10, door: 28, side: -1, ice: [] }];
  const c = new Classic(routes);
  c.finish(win()); c.finish(win()); c.finish(win());
  assert.equal(c.score, 3);                           // one per meeting, not 100
  assert.ok(!c.over);
  c.finish(late());
  assert.ok(c.over);
  assert.equal(c.score, 3);                           // the streak stands as the score

  const r = new Classic(routes);
  r.finish(win()); r.finish(win());
  r.finish(remote());
  assert.ok(r.over);
  assert.equal(r.score, 2);

  c.finish(win());                                    // the run is over; nothing more counts
  assert.equal(c.score, 3);
});

test('sleep: a fall resets the combo, the score is the highest combo, and a seed always gives the same street', () => {
  const { clean, perfect, 'gate-skid': skid } = MODE_CONFIG.combo;
  const s = new Sleep(42);
  assert.equal(s.phase, 'commute');
  assert.equal(s.over, false);
  assert.equal(s.track(['clean']), clean);
  assert.equal(s.track(['clean', 'clean']), 2 * clean);
  assert.equal(s.track(['gate', 'gate-skid']), skid); // a skid through a marked checkpoint
  assert.equal(s.checks, 1);
  const peak = s.score;
  assert.ok(peak > 0);
  assert.equal(s.track(['fall']), 0);                 // a fall breaks the chain
  assert.equal(s.combo, 0);
  assert.equal(s.score, peak);                        // ...but not the score
  assert.equal(s.track(['perfect']), perfect);        // a new chain, smaller than the peak
  assert.equal(s.combo, perfect);
  assert.equal(s.score, peak);                        // the score is the highest combo, not the last
  assert.deepEqual(street(42), street(42));           // the seed belongs to the run setup
  assert.notDeepEqual(street(42), street(43));
  assert.deepEqual(new Sleep(42).route, new Sleep(42).route);
});

test('save: Sleep unlocks after one Friday and three perfect recoveries, and Save survives broken storage', () => {
  // Three perfect recoveries but no Friday: still locked.
  const noFriday = new Save(memoryStore());
  noFriday.addPerfects(3);
  assert.equal(noFriday.sleepUnlocked, false);

  // One Friday, two perfects: still locked.
  const almost = new Save(memoryStore());
  almost.addFriday();
  almost.addPerfects(2);
  assert.equal(almost.sleepUnlocked, false);

  // One Friday and three perfects across two runs: unlocked.
  const ready = new Save(memoryStore());
  ready.addFriday();
  ready.addPerfects(2);
  ready.addPerfects(1);
  assert.equal(ready.sleepUnlocked, true);

  // Storage that throws on every call: no crash, the game runs on in-memory defaults.
  const broken = new Save(brokenStore);
  assert.deepEqual(broken.data.best, { weekend: 0, arcade: 0, classic: 0, sleep: 0 });
  assert.equal(broken.post('classic', 7), true);
  assert.equal(broken.data.best.classic, 7);
  broken.addFriday();
  broken.addPerfects(3);
  assert.equal(broken.sleepUnlocked, true);

  // Garbage in storage is treated as a first run.
  const garbage = new Save({ getItem: () => 'not json{', setItem: () => {} });
  assert.equal(garbage.data.best.weekend, 0);
  assert.equal(garbage.sleepUnlocked, false);
});

test('points: early arrival, clean ice, saves and a day without a fall pay extra, and staying up multiplies it', () => {
  const day = { left: 90, cleans: 2, recovers: 2, perfects: 1, falls: 0 };
  assert.equal(meetingPoints(day, 1).total, 100 + 30 + 30 + 50 + 10 + 25);
  assert.equal(meetingPoints(day, 5).total, 100 + 2 * 145);
  assert.equal(meetingPoints(day, 50).total, 100 + 2 * 145);     // the multiplier stops at 2
  assert.equal(meetingPoints({ ...day, falls: 1 }, 0).total, 100 + 120);
  const w = new Weekend(), made = falls => ({ ...win(), left: 0, cleans: 1, falls });
  w.finish(made(0)); w.finish(made(0)); assert.equal(w.last.times, 1.25);
  w.finish(made(1)); assert.equal(w.last.times, 1); assert.equal(w.streak, 0);
});

test('weekend: you rest in the meeting, longer if you were early, and saved time comes with you', () => {
  const after = (sp, spare) => { const w = new Weekend(); w.finish({ state: 'WIN', carry: { hp: 80, sp, spare } }); return w.carry; };
  assert.equal(after(0, 0).sp, 12); assert.equal(after(0, 120).sp, 32); assert.equal(after(95, 120).sp, 100);
  assert.equal(after(0, 120).spare, 120); assert.equal(after(0, 120).hp, 80);
});

test('wardrobe: ordinary things are bought once, signature ones are earned or cost 5 to 10 times as much', () => {
  const W = require('../wardrobe.js'), s = new Save(memoryStore()), d = s.data, sale = W.OUTFITS.filter(e => e.price && !e.signature && !e.luxury), special = W.OUTFITS.filter(e => e.signature);
  assert.deepEqual(W.OUTFITS.filter(e => W.open(e, d)).map(e => e.id), ['standard']); assert.equal(new Set(W.OUTFITS.map(e => e.id)).size, W.OUTFITS.length);
  assert.equal(special.length, Object.keys(W.SIGNATURE).length, 'every signature outfit is really in the game');
  assert.ok([...sale, ...special].every(e => e.price % 1000 === 980)); assert.ok(sale.some(e => e.price <= MODE_CONFIG.first_pay), 'a new player can afford something');
  const usual = sale.map(e => e.price).sort((a, b) => a - b)[sale.length >> 1]; for (const e of special) assert.ok(e.price >= 34980 && e.price <= 69980, `${e.id} costs ${e.price}, the usual is ${usual}`);
  const cheap = sale[0], dear = special[0];
  assert.equal(s.buy(dear.id, dear.price), false); assert.equal(d.yen, MODE_CONFIG.first_pay);
  assert.equal(W.worn('outfit', cheap.id, d).id, 'standard'); assert.equal(s.buy(cheap.id, cheap.price), true); assert.equal(d.yen, MODE_CONFIG.first_pay - cheap.price);
  assert.equal(W.worn('outfit', cheap.id, d), cheap); s.earn(1e6); assert.equal(s.buy(cheap.id, cheap.price), false, 'not twice'); assert.equal(s.buy('x', 0), false); assert.equal(s.buy('x', -5), false);
  assert.equal(s.buy(dear.id, dear.price), true); assert.ok(W.open(dear, d)); assert.equal(W.earned(dear, d), false, 'bought is not earned');
  const before = { ...d }; s.record({ [dear.feat]: dear.need }); assert.ok(W.earned(dear, d)); assert.ok(W.news(before, d).includes(dear)); s.record({ [dear.feat]: 0 }); assert.ok(W.earned(dear, d), 'a worse run takes nothing away');
  assert.equal(W.dream(10, d), undefined);
});

test('feats: count within one run, and streaks break', () => {
  const { Feats } = require('../modes.js'), f = new Feats(), go = (...l) => l.forEach(e => f.track(e));
  go(['corner', 'sweep'], ['corner', 'sweep'], ['corner'], ['corner', 'sweep']); assert.equal(f.best.sweeps, 2); assert.equal(f.best.corners, 4); assert.equal(f.best.steady, 4);
  go(['fall'], ['corner']); assert.equal(f.best.steady, 4); assert.equal(f.now.steady, 1);
  go(['clean'], ['clean'], ['skid'], ['clean']); assert.equal(f.best.clean, 2); go(['recover', 'perfect'], ['close'], ['bonk']); assert.equal(f.best.perfects, 1); assert.equal(f.best.closes, 1); assert.equal(f.best.bonks, 1);
  f.friday('first'); assert.equal(f.best.tidy, 0, 'there was a fall'); f.monday(); f.friday('double'); assert.equal(f.best.tidy, 1); assert.equal(f.best.doubles, 1); assert.equal(f.best.weeks, 2);
});

test('money: harder weeks pay more, and a lost run pays only what is left', () => {
  const { payRate, toYen } = require('../modes.js'), rates = [1, 2, 3, 4, 5, 6, 50].map(payRate);
  assert.deepEqual(rates, [1, 1.5, 2, 2.5, 3, 3, 3]); assert.equal(toYen('weekend', 500), 5000); assert.equal(toYen('test', 500), 0);
  const store = memoryStore(), s = new Save(store); s.earn(500); s.earn(0); s.earn(-900); assert.equal(new Save(store).data.yen, MODE_CONFIG.first_pay + 500);
});

test('obstacles: every street leaves room to pass, and Work Week has none before the third week', () => {
  const { Arcade } = require('../modes.js');
  for (let seed = 0; seed < 40; seed++) for (const leg of new Arcade(seed).route.legs) for (const o of leg.obstacles) {
    const left = (o.kind === 'crossing' ? 0 : o.x) - o.half + 1.5, right = 1.5 - (o.kind === 'crossing' ? 0 : o.x) - o.half;
    assert.ok(Math.max(left, right) >= 0.6, `${o.name} leaves ${left.toFixed(2)} and ${right.toFixed(2)}`); assert.ok(o.s >= 8 && o.s <= leg.door - 6);
  }
  const w = new Weekend(), seen = []; for (let week = 1; week <= 9; week++) { let n = 0; for (let d = 0; d < 5; d++) { n += (w.route.obstacles || []).length; w.finish(win()); } seen.push(n); w.choose('double'); }
  assert.equal(seen[0] + seen[1], 0); assert.ok(seen[2] > 0); assert.ok(seen[8] > seen[2]);
});

test('scenery: every day and district has a look, and the plain ones come first', () => {
  const S = require('../scenery.js'), T = require('../themes.js');
  for (let d = 0; d < 5; d++) assert.equal(S.workday(1, d), T[d]);
  for (let w = 1; w <= 60; w++) for (let d = 0; d < 5; d++) assert.ok(S.workday(w, d));
  assert.ok(S.arcade().length >= 8 && S.arcade().every(Boolean)); assert.equal(S.arcade()[0], T[0]);
});

test('errands: medals, prizes and versions', () => {
  const { Errand, medalFor, errandOpen, course } = require('../modes.js'), E = require('../errands.js'), P = MODE_CONFIG.errands.prize;
  assert.deepEqual([9, 10, 10.01, 12, 14.9, 15, 15.1, null].map(t => medalFor(t, [10, 12, 15])), [3, 3, 2, 2, 1, 1, 0, 0]);
  assert.equal(new Set(E.map(e => e.id)).size, E.length); for (const e of E) for (const [k, r] of Object.entries(e.routes)) { assert.ok(r.medals[0] < r.medals[1] && r.medals[1] < r.medals[2]); const c = course(e, k); assert.equal(c.legs.length, r.legs.length); assert.ok(!c.legs[c.legs.length - 1].corner); assert.ok(c.clock > r.medals[2]); }
  const e = E.find(q => q.routes.B), run = new Errand(e, 'B'); assert.deepEqual(run.medals, e.routes.B.medals); run.finish({ state: 'WIN', tick: Math.floor(run.medals[0] * 60) }); assert.equal(run.medal, 3); assert.ok(run.over); run.finish({ state: 'WIN', tick: 1 }); assert.equal(run.medal, 3);
  const lost = new Errand(e); lost.finish({ state: 'LATE', tick: 60 }); assert.equal(lost.time, null); assert.equal(lost.medal, 0);
  const s = new Save(memoryStore()), y = s.data.yen; assert.equal(s.postErrand('x', null, 0), 0); assert.equal(s.postErrand('x', 12, 1), P[1]); assert.equal(s.postErrand('x', 9, 3), P[3] - P[1]); assert.equal(s.postErrand('x', 13, 1), MODE_CONFIG.errands.again);
  assert.deepEqual(s.data.errands.x, { medal: 3, time: 9 }); assert.equal(s.data.yen, y + P[3] + MODE_CONFIG.errands.again); assert.equal(s.medalCount, 1); assert.ok(errandOpen(MODE_CONFIG.errands.open, 1) && !errandOpen(MODE_CONFIG.errands.open, 0));
  const first = s.version(e, 0.9); assert.equal(first, 'B'); assert.equal(s.version(e, 0.1), 'B', 'decided once'); assert.equal(s.version({ id: 'one', routes: { A: {} } }, 0.9), 'A');
});

test('luxury: there is something to buy with billions, and it is never in a pack', () => {
  const W = require('../wardrobe.js'), s = new Save(memoryStore()), lux = [...W.OUTFITS, ...W.BAGS].filter(e => e.luxury); assert.ok(lux.reduce((n, e) => n + e.price, 0) > 4e9); assert.equal(Math.max(...lux.map(e => e.price)), 3776 * 1e6);
  for (const k of ['outfit', 'bag']) for (const p of W.packs(k, s.data)) assert.ok(p.items.every(e => !e.luxury)); s.earn(3776e6); const deed = lux.find(e => e.price === 3776e6); assert.equal(s.buy(deed.id, deed.price), true); assert.equal(s.data.yen, MODE_CONFIG.first_pay); assert.equal(W.worn('bag', deed.id, s.data), deed);
});

test('packs, raises, and mixing shoes, suit and gloves', () => {
  const W = require('../wardrobe.js'), S = require('../skins.js'), s = new Save(memoryStore()), d = s.data, list = W.packs('outfit', d), p = list[0], ids = p.items.map(e => e.id);
  assert.ok(list.length); for (const q of list) { assert.ok(q.items.length >= 3 && q.items.every(e => !e.signature)); assert.ok(q.price < q.full && q.price > q.full * 0.7); }
  assert.equal(s.buyAll(ids, p.price), false); s.earn(1e6); const had = d.yen; assert.equal(s.buyAll(ids, p.price), true); assert.equal(d.yen, had - p.price); assert.ok(p.items.every(e => W.open(e, d)));
  assert.ok(!W.packs('outfit', d).some(q => q.id === p.id)); assert.equal(s.buyAll(ids, p.price), false);
  assert.deepEqual([0, 1, 2, 3, 25, 99].map(fridays => W.rank({ fridays }).level), [0, 1, 1, 2, 6, 6]); assert.equal(W.rank({ fridays: 3 }).bonus, 1.2);
  const [a, b, c] = W.OUTFITS.slice(1).map(e => e.item), m = S.mix(a, b, c); assert.equal(m.shape, a.shape); assert.equal(m.colors.shoe, a.colors.shoe); assert.equal(m.sound, a.sound); assert.equal(m.colors.trousers, b.colors.trousers); assert.equal(m.pattern, b.pattern); assert.equal(m.colors.glove, c.colors.glove);
});

test('every kept street gets its turn in Arcade, and a seed always gives the same order', () => {
  const S = require('../scenery.js'), T = require('../themes.js'), K = require('../kept.js'), a = S.arcade(5);
  for (const p of K.places) assert.ok(a.includes(p), p.name); assert.equal(a[0], T[0]);
  assert.deepEqual(S.arcade(5), a); assert.notDeepEqual(S.arcade(6), a);
});
test('the shop keeps sets together, and the set button visits each one once', () => {
  const W = require('../wardrobe.js');
  for (const list of [W.OUTFITS, W.BAGS]) {
    const set = e => e.item && e.item.set, sets = new Set(list.map(set)), seen = [];
    let at = 0; do { seen.push(set(list[at])); at = W.nextSet(list, at); } while (at !== 0 && seen.length < 500);
    assert.equal(seen.length, sets.size); assert.equal(new Set(seen).size, sets.size);
  }
});

test('Wardrobe goals survive reload, track pay and retire on purchase or skill unlock', () => {
  const W = require('../wardrobe.js'), store = memoryStore(), s = new Save(store);
  assert.equal(W.goal(s.data), null);
  for (const list of [W.BAGS, W.OUTFITS]) {
    const item = list.find(e => e.price && !e.signature);
    s.data.wish = item.id;
    s.data.yen = item.price - 100;
    s.write();
    assert.deepEqual(W.goal(new Save(store).data), { entry: item, remaining: 100 });
    s.earn(110);
    assert.equal(W.goal(s.data).remaining, 0);
    assert.ok(s.buy(item.id, item.price));
    assert.equal(W.goal(s.data), null);
  }
  const special = W.OUTFITS.find(e => e.signature);
  s.data.wish = special.id;
  assert.ok(W.goal(s.data));
  s.record({ [special.feat]: special.need });
  assert.equal(W.goal(s.data), null);
  s.data.wish = 'retired';
  assert.equal(W.goal(s.data), null);
});

test('Daily best saves only faster ghosts, pays once and leaves medals alone', () => {
  const store = memoryStore(), s = new Save(store), day = '2026-12-31';
  assert.equal(s.postDaily(day, null, 'miss'), 0);
  assert.equal(s.postDaily(day, 20, 'first'), 1000);
  assert.equal(s.postDaily(day, 19, 'best'), 0);
  assert.equal(s.postDaily(day, 22, 'slow'), 0);
  assert.equal(new Save(store).data.daily.tape, 'best');
  assert.equal(s.medalCount, 0);
  assert.equal(s.postDaily('2027-01-01', 21, 'next'), 1000);
});

test('Gold trim requires a complete set and leaves original colors intact', () => {
  const W = require('../wardrobe.js');
  for (const list of [W.OUTFITS, W.BAGS]) {
    const e = list[1], key = e.item.set, d = { owned: [], gold: { [key]: true } };
    assert.equal(W.finish(e,d), e.item);
    d.owned = list.filter(q => q.item?.set === key).map(q => q.id);
    assert.ok(W.collection(e,d).complete);
    assert.equal(W.finish(e,d).colors.trim, '#ffd23f');
    assert.equal(W.finish(list[0],d), list[0].item);
    d.gold[key] = false;
    assert.equal(W.finish(e,d), e.item);
  }
});
