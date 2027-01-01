// The game modes, as plain rules: no DOM, no graphics, no clock. Works in the browser (window.Modes) and in Node.
//
// Every mode has: phase, route (the layout to play now), carry (HP, SP and spare time to start it with), finish(sim).
// `over` is true once the run has ended, and `score` is then the number to post.
const Modes = (() => {
const Rules = typeof require !== 'undefined' ? require('./sim.js') : Late;
const PIECES = typeof require !== 'undefined' ? require('./pieces.js') : window.PIECES;
const OBSTACLES = typeof require !== 'undefined' ? require('./obstacles.js') : window.OBSTACLES;

const MODE_CONFIG = {
  arcade: {
    lead: 4, piece: 10, runway: 6,    // metres of clear street after a corner, per piece, and before the next corner
    points: { corner: 50, sweep: 25, clean: 15, save: 10, perfect: 50, close: 20 },
    from: { still: 2, crossing: 5, sliding: 8, stopping: 11, works: 15 },   // the street where each kind of obstacle first turns up
    crowd: 3,                         // most obstacles on one street
    times_step: 0.25, times_max: 3,   // the multiplier grows this much per corner without a fall, up to this
    ramp: 24,                         // corners until it is as hard as it gets
    slack: [1.5, -1.9],               // spare seconds per street, on the first and once it is that hard
    district: 3,                      // streets before the scenery changes
  },
  meeting: 100,                      // points per meeting made
  early: 20,                         // per second left on the clock
  style: { clean: 15, save: 10, perfect: 50, dignity: 25 },   // per clean ice crossing, save, perfect save, and a day without a fall
  streak: [1, 1.25, 1.5, 1.75, 2],   // multiplies early and style points: 1st, 2nd... meeting in a row without a fall
  rest: { base: 12, early: 10 },     // SP you get back in a weekday meeting, and per saved second. Early means a chair
  bonus: { restaurant: 100, karaoke: 200 },
  overtime: [1, 1.5, 2, 2.5, 3],     // what a week pays: the 1st, 2nd... week of a run. The last one goes on for ever
  errands: { open: 3, patience: 1.25, prize: [0, 500, 1500, 4000], again: 200 },   // the clock runs out at bronze times patience. Prizes for none, bronze, silver, gold; better medals pay the difference
  yen: { weekend: 10, arcade: 3, sleep: 100 },   // yen per point when a run ends
  first_pay: 3000,                   // what a new player starts with
  warrior_penalty: 0.5,              // a failed Weekend Warrior week costs this share of the locked score
  week_ice: 0.1,                     // each extra week makes the patches between start and door this much longer, metres
  crowds: { week: 3, kinds: ['still', 'stopping', 'crossing', 'works', 'sliding'] },   // from this week on there are people about, and one more kind every week
  week_spare: 120,                   // every new week, and every night out, starts with exactly this much time saved, ticks
  week_max: 5,                       // weeks stop getting harder here
  after_bonus_hp: 25,                // a disastrous night out still leaves you this much HP on Monday
  classic_rest: 32,                  // Classic's meetings give back this much SP
  classic_slack: [0.4, 0.08, -0.06],  // spare seconds on route 1, less per route, never below. Below 0 you live off saved time
  perfects_to_unlock: 3,
  combo: { clean: 1, perfect: 2, 'gate-skid': 3 },
};

// Score of a week that ends well or badly. `base` is what was staked or locked before it.
function settle(kind, won, base, earned, bonus) {
  if (kind === 'double') return won ? base * 2 + earned : 0;
  if (kind === 'warrior') return won ? base + earned + bonus : base - Math.round(base * MODE_CONFIG.warrior_penalty);
  return earned;                     // first week: what you made is yours
}

const payRate = week => MODE_CONFIG.overtime[Math.min(week, MODE_CONFIG.overtime.length) - 1];
const toYen = (mode, score) => Math.round(score * (MODE_CONFIG.yen[mode] || 0));

// Points for one meeting made, as rows to show and a total. `streak` is how many in a row without a fall, this one included.
function meetingPoints(sim, streak) {
  const c = MODE_CONFIG, st = c.style, perfect = sim.perfects || 0, rows = [];
  const add = (label, points) => { if (points > 0) rows.push([label, points]); };
  add('Early', Math.round((sim.left || 0) / 60 * c.early));
  add('Clean ice', (sim.cleans || 0) * st.clean);
  add('Perfect save', perfect * st.perfect);
  add('Save', ((sim.recovers || 0) - perfect) * st.save);
  if (sim.falls === 0) add('Dignity', st.dignity);
  const times = c.streak[Math.min(Math.max(streak, 1), c.streak.length) - 1], extra = rows.reduce((sum, r) => sum + r[1], 0);
  return { rows: [['Meeting', c.meeting], ...rows], times, total: c.meeting + Math.round(extra * times) };
}

// You sit down in the meeting. The earlier you arrive, the longer you sit.
function rested(carry) {
  const { base, early } = MODE_CONFIG.rest;
  return { ...carry, sp: Math.min(carry.sp + base + early * carry.spare / 60, 100) };
}

class Weekend {
  constructor(bonusRoutes = BONUS_ROUTES) {
    this.bonusRoutes = bonusRoutes; this.carry = {};
    this.week = 1; this.kind = 'first'; this.base = this.earned = this.pending = this.score = 0;
    this.phase = 'commute'; this.day = 0; this.fridays = 0;
    this.streak = 0; this.last = null;   // meetings in a row without a fall, and the points of the latest one
  }
  get over() { return this.phase === 'over'; }

  get route() {
    if (this.phase === 'bonus') return Rules.makeDay(this.bonusRoutes[this.night]);
    const n = Math.min(this.week, MODE_CONFIG.week_max) - 1, d = Rules.WEEK[this.day];
    return Rules.makeDay({
      ...d,
      ice: d.ice.map(([a, b, strip]) => b > d.door - 1 ? [a, b, strip] : [a, b + n * MODE_CONFIG.week_ice, strip]),
      obstacles: this.week < MODE_CONFIG.crowds.week ? [] : crowd({ ...d, vending: [].concat(d.vending ?? []) }, MODE_CONFIG.crowds.kinds.slice(0, this.week - MODE_CONFIG.crowds.week + 2), this.week < MODE_CONFIG.crowds.week + 2 ? 1 : 2, dice(this.week * 10 + this.day)),
    }, this.day);
  }

  finish(sim) {
    if (this.phase !== 'commute' && this.phase !== 'bonus') return;      // nothing pays out twice
    const won = sim.state === 'WIN';
    this.carry = sim.carry;
    if (this.phase === 'bonus') {
      this.pending = won ? MODE_CONFIG.bonus[this.night] : 0;
      this.carry.hp = Math.max(this.carry.hp, MODE_CONFIG.after_bonus_hp);
      this.newWeek(); this.phase = 'commute'; this.day = 0;
      return;
    }
    if (!won) { this.score = settle(this.kind, false, this.base, this.earned, this.pending); this.phase = 'over'; return; }
    this.streak = sim.falls ? 0 : this.streak + 1;
    this.last = meetingPoints(sim, this.streak);
    this.earned += Math.round(this.last.total * payRate(this.week));
    this.carry = rested(this.carry);
    if (++this.day < Rules.WEEK.length) return;
    this.score = settle(this.kind, true, this.base, this.earned, this.pending);
    this.fridays++; this.phase = 'friday';
  }

  // You slept, or at least sat down. Injuries stay.
  newWeek() { this.carry.sp = 100; this.carry.spare = MODE_CONFIG.week_spare; }

  // What the Friday screen has to show before the player picks.
  get offers() {
    const now = this.score, week = Math.round(MODE_CONFIG.meeting * Rules.WEEK.length * payRate(this.week + 1));   // the least it can bring
    const keep = settle('warrior', false, now, 0, 0), night = b => ({ win: settle('warrior', true, now, week, MODE_CONFIG.bonus[b]), lose: keep, risk: now - keep });
    return { pto: { win: now, lose: now, risk: 0 }, double: { win: settle('double', true, now, week, 0), lose: 0, risk: now }, restaurant: night('restaurant'), karaoke: night('karaoke') };
  }

  choose(pick) {
    if (this.phase !== 'friday') return false;
    if (pick === 'pto') { this.phase = 'over'; return true; }
    if (pick !== 'double' && !(pick in MODE_CONFIG.bonus)) return false;
    this.kind = pick === 'double' ? 'double' : 'warrior';
    this.base = this.score; this.earned = this.pending = 0; this.week++; this.day = 0;
    this.night = pick === 'double' ? null : pick;
    this.newWeek();
    this.phase = this.night ? 'bonus' : 'commute';
    return true;
  }
}

class Classic {
  constructor(routes) { this.routes = routes; this.score = 0; this.carry = {}; this.phase = 'commute'; }
  get over() { return this.phase === 'over'; }
  get route() {
    const n = this.score, r = this.routes[n % this.routes.length], [first, less, least] = MODE_CONFIG.classic_slack;
    const flip = Math.floor(n / this.routes.length) % 2 ? -1 : 1;                   // second time round, mirrored
    return Rules.makeDay({ ...r, side: r.side * flip, clock: +(r.par + Math.max(first - less * n, least)).toFixed(2) }, n);
  }
  finish(sim) {
    if (this.over) return;
    this.carry = sim.carry;
    this.carry.sp = Math.min(this.carry.sp + MODE_CONFIG.classic_rest, 100);
    if (sim.state === 'WIN') this.score++; else this.phase = 'over';
  }
}

// One endless street with a time check every 30 m. The seed is part of the setup, so a seed always gives the same street.
class Sleep {
  constructor(seed) { this.seed = seed; this.carry = {}; this.phase = 'commute'; this.combo = this.score = this.checks = 0; this.route = street(seed); }
  get over() { return this.phase === 'over'; }
  // Call once per tick with sim.events. Returns the points just added, 0 for none.
  track(events) {
    if (this.over) return 0;
    if (events.includes('gate')) this.checks++;
    if (events.includes('fall')) { this.combo = 0; return 0; }
    let add = 0;
    for (const e of events) add += MODE_CONFIG.combo[e] || 0;
    this.combo += add; this.score = Math.max(this.score, this.combo);
    return add;
  }
  finish() { this.phase = 'over'; }
}

// Endless streets joined by corners, each corner with fresh time on the clock. The seed gives the streets.
class Arcade {
  constructor(seed, pieces = PIECES) { this.seed = seed; this.carry = {}; this.phase = 'commute'; this.points = this.corners = this.metres = 0; this.times = 1; this.route = blocks(seed, pieces); }
  get over() { return this.phase === 'over'; }
  get score() { return this.points + Math.floor(this.metres); }
  // Call once per tick with the sim. Returns the points just added, 0 for none.
  track(sim) {
    if (this.over) return 0;
    const c = MODE_CONFIG.arcade, p = c.points, e = sim.events; this.metres = Math.max(this.metres, sim.metres);
    if (e.includes('fall')) { this.times = 1; return 0; }
    let add = 0;
    for (const k of ['corner', 'sweep', 'clean']) if (e.includes(k)) add += p[k];
    if (e.includes('perfect')) add += p.perfect; else if (e.includes('recover')) add += p.save;
    if (e.includes('close')) add += p.close;
    add = Math.round(add * this.times); this.points += add;
    if (e.includes('corner')) { this.corners++; this.times = Math.min(this.times + c.times_step, c.times_max); }
    return add;
  }
  finish() { this.phase = 'over'; }
}
const halfWidth = q => +Math.max(...q.boxes.map(b => Math.abs(b.at[0]) + b.size[0] / 2)).toFixed(2);
// Puts up to `many` obstacles on a street: on dry ground, away from machines, the door and each other, with room to pass.
function crowd({ ice, vending, door }, kinds, many, luck, models = OBSTACLES, first) {
  const out = [];
  for (let i = 0; i < many; i++) {
    const kind = i === 0 && first || kinds[luck() * kinds.length | 0], able = models.filter(q => q.kind === kind), last = door - (kind === 'stopping' ? 13 : 6), spots = [];
    for (let s = 8; s <= last; s++) if (ice.every(([a, b]) => s < a - 2 || s > b + 3.5) && vending.every(v => Math.abs(v - s) > 2.5) && out.every(o => Math.abs(o.s - s) > 7)) spots.push(s);
    if (!spots.length || !able.length) continue;
    const model = able[luck() * able.length | 0], s = spots[luck() * spots.length | 0], dir = luck() < 0.5 ? -1 : 1, half = halfWidth(model);
    out.push({ kind, name: model.name, half, s, x: kind === 'works' ? dir * (1.5 - half) : [-0.7, 0, 0.7][luck() * 3 | 0], dir });
  }
  return out;
}
const FIRST = { 2: 'still', 5: 'crossing', 8: 'sliding', 11: 'stopping', 15: 'works' };        // the first of each kind, if that street has one at all
function blocks(seed, pieces, count = 150, models = OBSTACLES) {
  const c = MODE_CONFIG.arcade, rnd = dice(seed), luck = dice(seed + 977), legs = []; let last = null, side = 0, same = 0;
  for (let k = 0; k < count; k++) {
    const hard = Math.min(k / c.ramp, 1), n = k === 0 ? 2 : 2 + (rnd() < 0.4 ? 1 : 0), ice = [], vending = [];
    for (let i = 0; i < n; i++) {
      // Tiers creep up: only easy ones at first, brutal ones near the end of the ramp.
      const top = k === 0 ? 1 : 1.6 + hard * 2.9, low = hard * 1.6, pool = pieces.filter(p => p.tier <= top && p.tier >= low && p !== last && !(k === 0 && i === 0 && p.ice.length)), p = pool[rnd() * pool.length | 0];
      const from = c.lead + i * c.piece, flip = rnd() < 0.5; last = p;
      for (const [a, b, strip] of p.ice) ice.push([from + a, from + b, flip ? (strip === 'left' ? 'right' : 'left') : strip]);
      if (p.vending !== undefined) vending.push(from + p.vending);
    }
    const turn = same >= 2 ? -side : rnd() < 0.5 ? -1 : 1; same = turn === side ? same + 1 : 1; side = turn;   // never three the same way: that would run back into itself
    const door = c.lead + n * c.piece + c.runway, time = door / 5 + 1.6 + ice.reduce((t, [a, b]) => t + 1.15 + (b - a) * 0.55, 0);
    // Obstacles stand on dry ground, away from machines and the corner, and leave room to pass.
    const kinds = Object.keys(c.from).filter(q => k >= c.from[q]), many = kinds.length ? Math.min(Math.floor(luck() * (2 + hard * 1.8)), c.crowd) : 0;
    const obstacles = crowd({ ice, vending, door }, kinds, many, luck, models, FIRST[k]);
    legs.push(Rules.makeLeg({ obstacles, name: 'Arcade', clock: +(time + obstacles.length * 0.5 + c.slack[0] + (c.slack[1] - c.slack[0]) * hard).toFixed(2), door, side: turn, ice, vending, district: Math.floor(k / c.district) }, k));
  }
  return { ...legs[0], legs };
}

// ---------- errands ----------
// A separate, unranked playtest. These routes never enter the errand catalog.
const TINY = [
  ['Boarding Group Z','PLC-074','bus','Your luggage has a head start.',[
    [21,1,[],['Luggage Trolley',9,-1]]]],
  ['Pigeon Payroll','PLC-075','office','The pigeons have voted to pay you in crumbs.',[
    [17,-1,[],['Pigeon Conference',8,1]],[16,1,[],['Salary Envelope',8,-1]]]],
  ['Copy Jam','PLC-079','mart','The copier escaped. Bring it back before lunch.',[
    [18,1,[[6,8,'left']]],[19,-1,[],['Escaped Photocopier',9,1]]]],
].map(([name,look,to,line,parts],i)=>({
  id:'tiny-'+i,tiny:true,name,look,to,line,from:'Break room',
  routes:{A:{medals:[[5.8,7,9],[9,11,14],[11,12,15]][i],legs:parts.map(([door,side,ice,o])=>({
    door,side,ice,obstacles:o?[[OBSTACLES.find(q=>q.name===o[0])?.kind,o[1],o[2],o[0]]]:[]
  }))}}
}));
// Menta's SLP-001 sheet, with edited captions and playtested target times.
const slopMaps = [
  ['Codfish Commuter','The cod honks. Traffic honks back in fluent fish.','9fb4c7','6d5f7a','fish',[20],'R','pigeon',6],
  ['Porcelain Throne Run','The toilet demands a queue. Sprint respectfully.','c9d8e0','8a6f5c','toilet',[18,21],'RL','ice',13],
  ['Iris Boulevard','Cross the street before the city blinks.','e8e3d9','4a5a6b','eyeball',[24],'L','copier',7],
  ['Slip Peel Avenue','The banana has its own bus stop.','f2e7c9','b7643f','banana',[19,16],'LR','ice',13],
  ['Browned In','Butter snow is forecast through lunch.','f6d48a','a9713d','toast',[22],'R','luggage',6.5],
  ['Hover Late','Your luggage was abducted. Again.','7fd4c1','3d4f66','UFO',[21,18],'RL','luggage',12],
  ['Ninefold Familiar','Nine lives. Nine red lights.','dcd3e8','5c4a63','cat',[17,20],'LR','pigeon',10],
  ['Oval Crossing','The egg is rocking. Yolk warning in effect.','fdf6e3','c98d5a','egg',[15,19],'RL','copier',10],
  ['Enamel Sprint','The city flosses between towers.','eaf4fb','7a8b99','tooth',[25],'L','ice',9]
];
const hazards={pigeon:'Pigeon Conference',copier:'Escaped Photocopier',luggage:'Luggage Trolley'};
for(const [name,line,sky,wall,icon,lengths,sides,hazard,target] of slopMaps){
  const legs=lengths.map((door,i)=>{
    const side=sides[i]==='R'?1:-1, at=Math.floor(door*.43);
    const model=OBSTACLES.find(o=>o.name===hazards[hazard]);
    return {door,side,ice:model?[]:[[at-2,at+1,side===1?'left':'right']],
      obstacles:model?[[model.kind,at,-side,model.name]]:[]};
  });
  TINY.push({id:'slop-'+icon,tiny:true,name,line,icon,sky:'#'+sky,wall:'#'+wall,
    from:'Break room',to:'office',look:'PLC-075',routes:{A:{legs,medals:[target,target+2,target+5]}}});
}
// Deal one sprint from each column. All twelve appear in four UTC days.
function slopDaily(now=Date.now()){
  const n=Math.floor(now/86400000);
  const maps=[0,1,2].map((col)=>TINY[3*((n*(col===1?3:1)+col)%4)+col]);
  return {n,maps};
}
const slopPay={finish:300,target:200,sweep:600};
// Streets joined by corners like Arcade's, but one clock for the whole way and a door at the end.
function course(errand, version = 'A') {
  const route = errand.routes[version] || errand.routes.A, last = route.legs.length - 1, clock = route.medals ? +(route.medals[2] * MODE_CONFIG.errands.patience).toFixed(1) : 90;
  const legs = route.legs.map((l, i) => {
    const obstacles = (l.obstacles || []).map(([kind, s, lane, name]) => { const model = OBSTACLES.find(q => q.kind === kind && (!name || name === q.name)), half = halfWidth(model); return { kind, name: model.name, half, s, dir: lane || 1, x: kind === 'works' ? (lane || 1) * (1.5 - half) : lane * 0.7 }; });
    return i < last ? Rules.makeLeg({ ...l, name: errand.name, obstacles, clock: i ? 0 : clock, district: 0 }, i) : Rules.makeDay({ ...l, name: errand.name, obstacles, clock: i ? 0 : clock, place: errand.to, district: 0 }, i);
  });
  return { ...legs[0], legs };
}
class Errand {
  constructor(errand, version = 'A') { this.errand = errand; this.version = version; this.route = course(errand, version); this.medals = (errand.routes[version] || errand.routes.A).medals; this.carry = {}; this.phase = 'commute'; this.time = null; this.medal = 0; this.score = 0; }
  get over() { return this.phase === 'over'; }
  finish(sim) { if (this.over) return; this.phase = 'over'; if (sim.state === 'WIN') { this.time = Math.round(sim.tick / 0.6) / 100; this.medal = medalFor(this.time, this.medals); } }
}
// 3 gold, 2 silver, 1 bronze, 0 none
const medalFor = (time, medals) => time === null || time === undefined ? 0 : 3 - [0, 1, 2].filter(i => time > medals[i]).length;
// Three errands are open from the start, and every medal opens one more.
const errandOpen = (index, medalCount) => index < MODE_CONFIG.errands.open + medalCount;

const SEGMENT = 30;
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function street(seed, segments = 200) {
  const rnd = dice(seed);
  const half = v => Math.round(v * 2) / 2, ice = [], gates = [], vending = [];
  let first = 0;
  for (let k = 0; k < segments; k++) {
    const from = k * SEGMENT, hard = Math.min(k / 12, 1);
    // One patch in each part of the segment. The last may lie across the time check: that is the one to skid through.
    const parts = rnd() < 0.25 + 0.35 * hard ? [[7, 9], [16, 18], [27, 28]] : [[8, 13], [22, 28]];
    let time = SEGMENT / 5 + 0.6;
    for (const [lo, hi] of parts) {
      const len = half(1.5 + rnd() * (1 + hard)), s = from + half(lo + rnd() * (hi - lo));
      ice.push([s, s + len, rnd() < 0.5 ? 'left' : 'right']); time += 1.15 + len * 0.55;
    }
    const clock = +(time + 1.25 - 1.2 * hard).toFixed(2);
    if (k === 0) first = clock; else gates.push({ s: from, clock });
    if (k % 3 === 2) vending.push(from + 14);
  }
  return Rules.makeDay({ name: '3 a.m.', clock: first, door: 1e6, side: -1, ice, vending, gates, endless: true });
}

const BONUS_ROUTES = {
  restaurant: { name: 'Restaurant', place: 'restaurant', clock: 10.3, door: 30, side: 1, ice: [[9, 11], [17, 19]] },
  karaoke: { name: 'Karaoke', place: 'karaoke', clock: 12, door: 30, side: -1, ice: [[8.5, 11.5], [17, 19.5], [28, 30]] },
};

// What you managed within one run, for the signature outfits. `best` holds the highest value each feat reached.
class Feats {
  constructor() { this.now = { closes: 0, perfects: 0, sweeps: 0, corners: 0, steady: 0, clean: 0, bonks: 0, weeks: 0, tidy: 0, doubles: 0 }; this.best = { ...this.now }; this.fell = false; }
  set(k, v) { this.now[k] = v; this.best[k] = Math.max(this.best[k], v); }
  add(k) { this.set(k, this.now[k] + 1); }
  // Once per tick, with sim.events.
  track(e) {
    if (!e.length) return;
    if (e.includes('close')) this.add('closes');
    if (e.includes('bonk')) this.add('bonks');
    if (e.includes('perfect')) this.add('perfects');
    if (e.includes('fall')) { this.fell = true; this.now.steady = 0; }
    if (e.includes('skid')) this.now.clean = 0;
    if (e.includes('clean')) this.add('clean');                                       // clean crossings in a row
    if (e.includes('corner')) { this.add('corners'); this.add('steady'); if (e.includes('sweep')) this.add('sweeps'); else this.now.sweeps = 0; }
  }
  monday() { this.fell = false; }
  friday(kind) { this.add('weeks'); if (!this.fell) this.set('tidy', 1); if (kind === 'double') this.set('doubles', 1); }
}

// A separate pay slip. Nothing here feeds the simulation or the ranked score.
class PaySlip {
  constructor() { this.total = 0; this.streak = 0; this.dirty = false; this.lines = {}; }
  add(label, amount) {
    this.lines[label] = (this.lines[label] || 0) + amount;
    this.total += amount;
  }
  track(events) {
    if (!events.length) return 0;
    const before = this.total;
    if (events.includes('perfect')) this.add('Perfect save', 100);
    if (events.includes('close')) this.add('Close call', 150);
    if (events.some(e => ['fall','bump','bonk','skid'].includes(e))) {
      this.dirty = true;
      this.streak = 0;
    }
    if (events.includes('corner')) {
      if (!this.dirty) {
        this.add('Clean corner', 200);
        if (++this.streak % 3 === 0) this.add('Three in a row', 500);
      }
      this.dirty = false;
    }
    return this.total - before;
  }
  finishLeg(won, falls, friday, weekFell) {
    if (won && !falls) this.add('No falls', 750);
    if (friday && !weekFell) this.add('Spotless week', 5000);
    this.streak = 0;
    this.dirty = false;
  }
  settle(save, improved, beatRival) {
    if (this.settled) return 0;
    this.settled = true;
    if (improved) this.add('Personal best', 1000);
    if (beatRival) this.add('Beat a rival', 500);
    return save.earn(this.total);
  }
}
const TITLES = [[0,'New hire'],[10000,'Salaried Employee'],[100000,'Comfortable'],[1e6,'Millionaire'],
  [1e7,'Financially Irresponsible'],[1e8,'Board Member'],[1e9,'Owns the Company'],[1e10,'Owns the Sidewalk']];
function wealth(total) {
  let i = 0;
  while (i+1 < TITLES.length && total >= TITLES[i+1][0]) i++;
  const [start,title] = TITLES[i], [target,next] = TITLES[i+1] || [];
  return { title, next, target, progress: next ? (total-start)/(target-start) : 1 };
}

// Bests and unlocks. `store` is localStorage or anything with getItem and setItem.
class Save {
  constructor(store) {
    this.store = store;
    this.data = { best: { weekend: 0, arcade: 0, classic: 0, sleep: 0 }, fridays: 0, perfects: 0, corners: 0, meetings: 0, closes: 0, outfit: 'standard', suit: null, gloves: null, bag: 'standard', yen: MODE_CONFIG.first_pay, owned: [], records: {}, errands: {}, versions: {}, fly: 0 };
    try { const d = JSON.parse(store.getItem('late.v2.save')); if (d) this.data = { ...this.data, ...d, best: { ...this.data.best, ...d.best } }; } catch (e) { /* first run, or storage is off */ }
    // Earlier saves only recorded the remaining balance. Exclude the starter grant.
    this.data.lifetime ??= Math.max(0, this.data.yen - MODE_CONFIG.first_pay);
    this.data.home ??= 0;
    this.data.residence ??= this.data.home;
  }
  // The 60 Hz clock stops on expiry. Estimate the remaining crossing time
  // inside the actual doorway without advancing the ranked simulation.
  miss(kind, sim, bonus = false) {
    if (!['weekend','classic','errand'].includes(kind) || bonus ||
        !['LATE','REMOTE'].includes(sim.state)) return;
    if (kind !== 'errand') this.data.missed = (this.data.missed || 0) + 1;
    const d = sim.day, speed = sim.vx*d.side;
    if (sim.state === 'LATE' && !d.corner && speed > 0 && sim.s >= d.door_s0 && sim.s <= d.door_s1) {
      const inside = sim.x*d.side - sim.c.half_width;
      if (inside > 0 && Math.round(100*(sim.c.door_depth-inside)/speed) === 1)
        this.data.photoFinish = 1;
    }
    this.write();
  }
  moveIn(rooms, index) {
    const d = this.data;
    if (!Number.isInteger(index) || !rooms[index] || index > d.home + 1) return false;
    if (index > d.home) {
      const price = rooms[index].price;
      if (!Number.isSafeInteger(price) || price <= 0 || d.yen < price) return false;
      d.yen -= price;
      d.home = index;
    }
    d.residence = index;
    this.write();
    return true;
  }
  write() { try { this.store.setItem('late.v2.save', JSON.stringify(this.data)); } catch (e) { /* storage is off */ } }
  // A posted best only ever goes up. Returns true for a new best.
  post(mode, score) { const better = score > this.data.best[mode]; if (better) { this.data.best[mode] = score; this.write(); } return better; }
  add(feat, n = 1) { if (n) { this.data[feat] += n; this.write(); } }                  // corners, meetings, closes
  // Keeps the best of each feat over all runs.
  record(best) { const r = { ...this.data.records }; let better = false; for (const k in best) if (best[k] > (r[k] || 0)) { r[k] = best[k]; better = true; } if (better) { this.data.records = r; this.write(); } }
  // Which version of an errand this player gets: decided once, by the coin passed in.
  version(errand, coin) { if (!errand.routes.B) return 'A'; if (!this.data.versions[errand.id]) { this.data.versions = { ...this.data.versions, [errand.id]: coin < 0.5 ? 'A' : 'B' }; this.write(); } return this.data.versions[errand.id]; }
  get medalCount() { return Object.values(this.data.errands).filter(e => e.medal).length; }
  // Files an errand result. Returns what it pays: the difference to the best medal so far, or a little for doing it again.
  postDaily(day, time, tape) {
    if (time === null || !tape) return 0;
    const old = this.data.daily;
    if (old && (old.day > day || (old.day === day && old.time <= time))) return 0;
    this.data.daily = { day, time, tape };
    this.write();
    return old?.day === day ? 0 : this.earn(1000);
  }
  postErrand(id, time, medal) {
    if (time === null) return 0;
    const old = this.data.errands[id] || { medal: 0, time: Infinity }, { prize, again } = MODE_CONFIG.errands;
    this.data.errands = { ...this.data.errands, [id]: { time: Math.min(time, old.time ?? Infinity), medal: Math.max(medal, old.medal) } }; this.write();
    return this.earn(Math.max(prize[medal] - prize[old.medal], again));
  }
  // Money only ever comes from a finished run, and only leaves through the shop.
  slopResult(id,time,n,now=Date.now()) {
    const today=slopDaily(now), map=today.maps.find(e=>e.id===id);
    if(!map || n!==today.n || !Number.isFinite(time) || time<=0 || this.data.slop?.n>n)return 0;
    const day=this.data.slop?.n===n?this.data.slop:{n,wins:{}};
    const old=day.wins[id]||0, rank=time<=map.routes.A.medals[0]?2:1;
    if(rank<=old)return 0;
    day.wins[id]=rank;
    this.data.slop=day;
    const sweep=!old && today.maps.every(e=>day.wins[e.id]);
    return this.earn((old?0:slopPay.finish)+(rank===2?slopPay.target:0)+(sweep?slopPay.sweep:0));
  }
  earn(yen) { if (yen > 0) { this.data.yen += yen; this.data.lifetime += yen; this.write(); } return yen; }
  buy(id, price) { if (id.startsWith("secret/") || !(price > 0) || this.data.yen < price || this.data.owned.includes(id)) return false; this.data.yen -= price; this.data.owned.push(id); this.write(); return true; }
  // All of it or nothing. Returns whether it was bought.
  buyAll(ids, price) { if (ids.some(id=>id.startsWith("secret/"))) return false; const fresh = ids.filter(id => !this.data.owned.includes(id)); if (!(price > 0) || !fresh.length || this.data.yen < price) return false; this.data.yen -= price; this.data.owned.push(...fresh); this.write(); return true; }
  addFriday() { this.data.fridays++; this.write(); }
  addPerfects(n) { if (n) { this.data.perfects += n; this.write(); } }
  get sleepUnlocked() { return this.data.fridays > 0 && this.data.perfects >= MODE_CONFIG.perfects_to_unlock; }
}

return { slopDaily, slopPay, TINY, MODE_CONFIG, BONUS_ROUTES, SEGMENT, Weekend, Arcade, Errand, Classic, Sleep, Feats, PaySlip, wealth, course, medalFor, errandOpen, Save, street, blocks, crowd, halfWidth, settle, meetingPoints, rested, payRate, toYen };
})();
if (typeof module !== 'undefined') module.exports = Modes;
