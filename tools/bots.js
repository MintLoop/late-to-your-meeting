// Scripted players for the balance gate. They see the sim and answer with one input per tick, like a thumb would.
// All randomness lives here (seeded), never in sim.js.
const { DAYS, Sim, CONFIG: C } = require('../sim.js'), { rested } = require('../modes.js');

function random(seed) {                         // mulberry32
  let a = seed >>> 0;
  const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  next.normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return next;
}

// kinds
//   walk     hold all the way
//   swipe    swipe as fast as a thumb can, no matter what
//   careful  sprint on dry ground, small steps on ice, walk the final turn
//   skilled  careful, but brakes a touch later and flicks into dry doorways without stopping: what practice gets you
//   clumsy   careful, but charges the first ice and misses the recovery; careful afterwards
//   greedy   careful, but takes everything after the last safe stretch flat out, then tries to turn back
// sd: timing error in seconds, applied to every brake point, every new sprint and every recovery tap
class Bot {
  constructor(kind, rng = null, sd = 0) { this.kind = kind; this.rng = rng; this.sd = sd; this.t = 0; this.touch = null; this.errors = {}; this.skids = 0; }

  // One timing error per decision, so the bot does not get to re-roll it every tick.
  error(key) { if (this.kind === 'skilled') return key.startsWith('skid') ? 0 : 0.06; return this.errors[key] ??= this.rng ? this.rng.normal() * this.sd : 0; }

  // A thumb: 'swipe' = down, flick 4 ticks later, stay down; 'tap' = down for 4 ticks; 'hold'.
  thumb(want, steer = 0) {
    const t = this.touch, gap = this.kind === 'swipe' ? 3 : 5;
    this.wait = Math.max((this.wait || 0) - 1, 0);
    if (!t) {
      if (this.wait || want === 'none') return { press: false, held: false, swipe: false, steer: 0 };
      this.touch = { kind: want, age: 0 };
      return { press: true, held: true, swipe: false, steer: want === 'swipe' ? 0 : steer };
    }
    t.age++;
    const lift = t.kind === 'tap' ? t.age >= 4 : t.kind === 'swipe' ? (want === 'swipe' ? t.age >= 12 : want !== 'keep') : want !== 'hold';
    if (lift) { this.touch = null; this.wait = t.kind === 'tap' ? (this.onIce ? 18 : 12) : gap; if (want === 'tap' && t.kind !== 'tap') this.wait = 2; return { press: false, held: false, swipe: false, steer: 0 }; }
    return { press: false, held: true, swipe: t.kind === 'swipe' && t.age === 4, steer };
  }

  aim(m, x, s) {
    const want = Math.atan2(x - m.x, s - m.s), d = Math.atan2(Math.sin(want - m.heading), Math.cos(want - m.heading));
    return Math.abs(d) < 0.03 ? 0 : Math.max(-1, Math.min(1, d * 3));
  }

  // Where to run to miss the next thing in the way, or null. It is noticed about a second and a half ahead, sooner or later by one error.
  dodge(m) {
    for (const t of m.things || []) {
      const ahead = t.s - m.s, close = m.speed + (t.kind === 'sliding' && t.on ? C.slide_speed : 0);
      if (t.passed || t.hit || ahead < -0.4 || ahead > Math.max(close, 1.5) * (1.5 - 3 * Math.abs(this.error('see' + t.name + m.leg)))) continue;
      const then = Math.max(ahead, 0) / Math.max(close, 1), x = t.kind === 'crossing' ? Math.max(-C.cross_edge, Math.min(C.cross_edge, t.x + (t.on ? t.dir * C.cross_speed * then : 0))) : t.x, need = t.half + C.body + 0.15;
      if (Math.abs(m.x - x) >= need) return m.x;
      const spots = [x - need, x + need].filter(v => Math.abs(v) <= 1.3); if (!spots.length) return x > 0 ? -1.2 : 1.2;
      return spots.sort((p, q) => Math.abs(p - m.x) - Math.abs(q - m.x))[0];
    }
    return null;
  }

  act(m) {
    if (this.kind === 'swipe') return this.thumb('swipe');
    this.onIce = m.ice;
    if (m.canBuy && m.sp < (this.thirst ?? 45)) return { press: false, held: false, swipe: false, steer: 0, buy: true };
    if (m.state === 'SKID') {
      if (m.st === 1) { this.touch = null; this.wait = 0; this.skids++; this.late = m.s > m.day.door - 6; this.tapAt = Math.round(39 + this.error('skid' + this.skids) * 60); }
      const miss = this.kind === 'clumsy' && this.skids === 1;
      return { press: !miss && m.st === Math.max(this.tapAt, 1), held: false, swipe: false, steer: 0 };
    }
    if (m.state !== 'MOVE') { this.touch = null; this.wait = 0; return { press: false, held: false, swipe: false, steer: 0 }; }

    const d = m.day, v = m.speed, doorX = d.side * (C.half_width + 1);
    const past = m.s > d.door_s1 - 0.3;
    if (this.kind === 'walk') {
      const near = m.s > d.door - 1.4;
      return this.thumb('hold', near ? this.aim(m, doorX, d.door) : 0);
    }
    if (past && Math.abs(m.s - d.door) > 3 && !m.winded) {    // jog back, but only once facing the right way
      const turn = this.aim(m, 0, d.door);
      if (Math.abs(turn) < 0.5) return this.thumb(m.chain < 1 && !(this.touch && this.touch.kind === 'swipe') ? 'swipe' : 'keep', turn);
    }
    if (past) return this.thumb('hold', this.aim(m, doorX, d.door));

    const lastSafe = Math.max(...d.ice.filter(p => p.s1 < d.door - 1).map(p => p.s1));
    const reckless = (this.kind === 'greedy' && m.s > lastSafe && !this.late) || (this.kind === 'clumsy' && this.skids === 0);
    const patch = d.ice.find(p => p.s1 > m.s);
    const stop = to => Math.max(v * v - to * to, 0) / (2 * C.brake_step) + v * 0.12;
    // Where the bot thinks it is: a late reaction at speed means further than planned.
    const seen = key => m.s - this.error(key) * v;

    if (reckless) {
      if (this.kind === 'greedy' && m.s > d.door - 3) return this.thumb(this.touch ? 'keep' : 'swipe', this.touch && this.touch.age > 5 ? d.side : 0);
      return this.thumb(m.chain < 3 ? 'swipe' : 'keep');
    }
    const lane = this.dodge(m), off = lane === null ? Math.abs(m.x) > 0.6 : Math.abs(m.x - lane) > 0.1;
    const centre = Math.abs(m.heading) > 0.05 || off ? this.aim(m, lane ?? 0, m.s + (lane === null ? 4 : 2.2)) : 0;
    if (patch) {
      const key = 'ice' + patch.s0, inside = m.s >= patch.s0;
      // In a hurry: brake as late as it believes it can. Braking restores stability too; walk off whatever is still missing.
      const brakeTime = Math.max(v - C.step_speed, 0) / C.brake_step;
      const settle = Math.max(C.slip_ice + 12 - m.stability - brakeTime * C.regain_step, 0) / C.regain_step * C.step_speed;
      if (inside && patch.s1 > d.door - 1) return this.thumb('tap', this.aim(m, d.side * 0.9, d.door + 0.3));
      if (inside || patch.s0 - seen(key) < stop(1.3) + settle) return this.thumb('tap', centre);
    }
    // A dry doorway: arrive on two swipes and flick 3 m early.
    if (this.kind === 'skilled' && !d.endless && !patch && m.chain <= 2 && m.running) {
      if (m.guide && m.guide.door) return { press: false, held: false, swipe: false, steer: 0 };
      if (m.s >= d.door - 3) { this.touch = null; return { press: true, held: true, swipe: false, flick: d.side, steer: 0 }; }
      if (m.chain === 2) return this.thumb(this.touch ? 'keep' : 'none', centre);
    }
    // The turn: walk it.
    if (d.door - 1.2 - seen('door') < stop(1.7)) return this.thumb('hold', m.s > d.door - 1.6 ? this.aim(m, doorX, d.door) : centre);

    const room = (patch ? patch.s0 : d.door - 1.2) - m.s, most = room > 7 ? 3 : room > 4 ? 2 : room > 2 ? 1 : 0;
    if (m.winded || most === 0) return this.thumb('hold', centre);
    if (this.touch && this.touch.kind !== 'swipe') return this.thumb('none');
    if (m.chain < most && !(this.touch && this.touch.age < 12 && m.chain === most)) return this.thumb('swipe', centre);
    return this.thumb(this.touch ? 'keep' : 'none', centre);
  }
}

function playDay(kind, day, { rng, sd, carry, config, thirst } = {}) {
  const m = new Sim(day, carry, config), bot = new Bot(kind, rng, sd), log = [];
  bot.thirst = thirst;
  while (!m.done) { m.update(bot.act(m)); if (m.turnSpeed === undefined && m.s > day.door - 3) m.turnSpeed = m.speed; if (m.events.length) log.push([m.tick, +m.s.toFixed(1), ...m.events]); }
  m.log = log;
  return m;
}
function playWeek(kind, { rng, sd, days = DAYS, config, thirst } = {}) {
  let carry = {}, made = 0, m;
  for (const day of days) { m = playDay(kind, day, { rng, sd, carry, config, thirst }); if (m.state !== 'WIN') break; made++; carry = rested(m.carry); }
  return { made, last: m };
}
module.exports = { random, Bot, playDay, playWeek };
