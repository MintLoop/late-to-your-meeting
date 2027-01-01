// You Are Late to Your Meeting! v2 movement rules.
//
// Plain JS at a fixed 60 ticks/s. No DOM, no Three.js, no randomness, no wall-clock time.
// Runs in the browser (window.Late) and in Node (require('./sim.js')).
//
//   Gestures  raw touches -> one input per tick {press, held, swipe, flick, steer}
//   Sim       one input per tick -> the world
//
// Units: metres, seconds, degrees. `s` is forward along the street, `x` is right. *_ticks are 1/60 s.
const Late = (() => {

const CONFIG = {
  hz: 60,
  half_width: 1.5,          // sidewalk is 3 m wide
  door_depth: 0.7,          // this far through the doorway counts as making it
  door_catch: 0.45,         // less than this far in and the door frame bounces you back out

  // Gestures (px are CSS px)
  swipe_px: 30,             // this far up...
  swipe_ms: 200,            // ...within this long
  flick_px: 40,             // this far sideways within swipe_ms is a flick: change lane, or turn into the door
  steer_dead_px: 8,
  steer_full_px: 70,

  wall_drag: 8,             // m/s^2 lost while rubbing along a wall or snowbank faster than a walk

  // Walking
  hold_ticks: 11,           // touch held this long becomes a walk
  swipe_wait_ticks: 12,     // while running, a new touch gets this long to become a swipe before it counts as a step
  step_ticks: 25,
  step_speed: 1.35,
  step_accel: 8,
  walk_start: 1.0,
  walk_speed: 1.7,
  walk_accel: 3,

  // Running
  run_speed: [3.2, 4.2, 5.0],   // after 1, 2, 3+ swipes
  run_accel: 12,
  chain_reset_speed: 2.2,   // slow below this and the next swipe is swipe 1 again
  limp_hp: 50,              // below this HP...
  limp_speed: 3.4,          // ...this is the top speed

  // Braking, m/s^2
  brake: 4,
  brake_step: 7,            // planting your feet stops you faster than letting go
  brake_ice: 1,
  brake_step_ice: 1.6,
  slush_speed: 1.6,
  brake_slush: 9,

  // Turning
  turn_slow: 200,           // deg/s at a standstill
  turn_fast: 110,           // deg/s at top speed
  side_grip: 5,             // how hard shoes can bend your momentum, m/s^2
  side_grip_ice: 1,

  // Flicks steer for you
  lane: 1.1,                // the side lanes, metres from the middle. Slush strips start at 0.7
  lane_ahead: 0.6,          // seconds of travel to look ahead when changing lane...
  lane_ahead_min: 1.4,      // ...and at least this many metres
  door_reach: 4,            // from this far before the door, a flick towards it turns you in

  // Stability, 0 to 100
  swipe_cost: [14, 24, 34], // 1st, 2nd, 3rd+ swipe in a chain
  swipe_cost_ice: 1.6,      // multiplier when you swipe while standing on ice
  swipe_floor: 12,          // swipes alone cannot topple you on dry ground; they leave you here
  turn_cost: 10,            // per radian turned, per m/s over turn_free_speed
  turn_free_speed: 2,
  turn_cost_ice: 2,
  ice_cost: 40,             // per second, per m/s over ice_free_speed
  ice_free_speed: 1.4,
  regain_walk: 35,          // per second, on dry ground
  regain_step: 70,
  mash_ticks: 14,           // on ice, steps closer together than this (0.23 s)...
  mash_cost: 14,            // ...cost this much each. Calm steps are free
  slip_dry: 5,              // skid when stability is below this
  slip_ice: 60,

  // Skid and recovery
  skid_grace_ticks: 9,      // taps ignored
  skid_open: 27,            // 0.45 s
  skid_close: 51,           // 0.85 s
  skid_decel: 1.2,
  recover_keep: 0.5,
  recover_stability: 80,
  recover_ticks: 24,
  sure_foot_ticks: 36,      // no new skid for this long after getting up

  // Falling
  fall_ticks: 140,
  fall_decel: 4,
  fall_decel_ice: 1.5,
  fall_hp: [25, 50],        // at walking speed, at top speed

  // Stamina
  sp_drain: 5,              // per second at a run
  sp_swipe: 6,
  sp_regen: 8,
  sp_ready: 25,             // winded until SP is back to here

  // Vending machine
  buy_reach: 1.4,           // metres either side of the machine
  buy_ticks: 48,            // 0.8 s standing still
  buy_sp: 25,

  // Recovery taps this close to the middle of the window are perfect
  perfect_ticks: 4,
  perfect_sp: 20,           // and give this much SP back

  carry_ticks: 180,         // spare time carried to the next day
  gate_carry_ticks: 60,     // spare time kept at a time check

  // Things in the way. Each one has a kind: still, works (still, but closes two lanes),
  // crossing (walks across once you are near), sliding (comes at you) or stopping (walks ahead of you, then stops for a photo)
  cross_trigger: 8, cross_speed: 1, cross_edge: 1.75,
  slide_trigger: 16, slide_speed: 2.2,
  stroll_trigger: 13, stroll_speed: 1.1, photo_gap: 5.5,
  body: 0.2,                // your half width, metres
  bump_reach: 0.45,         // how near in front or behind counts as touching
  bump_speed: 2.2,          // faster than this and a bump is a skid; slower and you just stop
  close_call: 0.4,          // pass at a run with less room than this and it is a close call

  // Corners
  corner_sp: 25,            // SP you get back at each one
  corner_reach: 5,          // like door_reach, from the middle of the corner
  sweep_speed: 2.8,         // round a corner faster than this and it is a sweep
  bonk_speed: 2.5,          // run into the snowbank faster than this and you notice
};

// Fixed layouts. Physics never change between days. Patches run s0..s1 and x0..x1; the strip beside one is slush.
const WEEK = [
  { name: 'Monday',    clock: 10, door: 28, side: -1, ice: [[9, 11]] },
  { name: 'Tuesday',   clock: 9.9, door: 29, side: -1, ice: [[9, 11], [27, 29]] },
  { name: 'Wednesday', clock: 11.1, door: 30, side: -1, ice: [[9, 11.5], [19, 21.5]], vending: 14.5 },
  { name: 'Thursday',  clock: 10.1, door: 29, side: 1,  ice: [[9, 11.5], [27, 29]] },
  { name: 'Friday',    clock: 11.8, door: 30, side: 1,  ice: [[9, 11], [17, 19], [28.5, 30.5]] },
];

// A layout as written by hand (or in levels/) -> what the simulation needs.
// Ice is [s0, s1] or [s0, s1, 'left' | 'right'], where the word is the side with the slush strip.
// Without the word the strip alternates, starting on the right. Ice at the door always covers the door side.
function makeDay(d, index = 0) {
  const ice = d.ice.map(([s0, s1, strip], k) => {
    const right = s1 > d.door - 1 ? d.side < 0 : strip ? strip === 'right' : k % 2 === 0;
    return right ? { s0, s1, x0: -1.5, x1: 0.7 } : { s0, s1, x0: -0.7, x1: 1.5 };
  });
  return { ...d, index, vending: [].concat(d.vending ?? []), door_s0: d.door - 1, door_s1: d.door + 1, end: d.door + 11, ice };
}
const DAYS = WEEK.map(makeDay);

// One street of an endless run. Its far end is a corner: a doorway as wide as the sidewalk that leads to the next street.
function makeLeg(d, index = 0) {
  const w = CONFIG.half_width;
  return { ...makeDay(d, index), corner: true, door_s0: d.door - w, door_s1: d.door + w, end: d.door + w - 0.05 };
}

const toward = (v, to, d) => v < to ? Math.min(v + d, to) : Math.max(v - d, to);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- gestures

// Feed touches in with their own timestamps, then call sample() once per tick.
class Gestures {
  constructor(config) { this.c = { ...CONFIG, ...config }; this.reset(); }

  reset() { this.id = null; this.edge = this.kick = this.fired = this.flicked = false; this.steer = this.flick = 0; this.trail = []; }

  // onPrompt: the touch landed on an item prompt, so it is never a step or a recovery.
  down(id, x, y, ms, onPrompt = false) {
    if (onPrompt || this.id !== null) return false;       // first finger only
    this.id = id; this.edge = true; this.fired = this.flicked = false; this.steer = 0;
    this.originX = x; this.trail = [{ x, y, ms }];
    return true;
  }

  move(id, x, y, ms) {
    if (id !== this.id) return;
    this.trail.push({ x, y, ms });
    while (ms - this.trail[0].ms > this.c.swipe_ms) this.trail.shift();
    const rising = this.trail.reduce((best, p) => p.y - y > best.y - y ? p : best);
    const up = rising.y - y, across = Math.abs(x - rising.x);
    if (!this.fired && up >= this.c.swipe_px && up > across) {
      this.fired = this.kick = true;
      this.originX = x;                                   // or every sprint would also turn you
    }
    const side = this.trail.reduce((best, p) => Math.abs(p.x - x) > Math.abs(best.x - x) ? p : best), over = x - side.x;
    if (!this.flicked && Math.abs(over) >= this.c.flick_px && Math.abs(over) > 1.5 * Math.abs(y - side.y)) {
      this.flicked = true; this.flick = Math.sign(over);
      this.originX = x;                                   // the flick does the turning
    }
    const dx = x - this.originX, a = Math.abs(dx);
    const swiping = !this.fired && up > this.c.steer_dead_px && up > across;
    this.steer = swiping || a < this.c.steer_dead_px ? 0 : clamp(dx / this.c.steer_full_px, -1, 1);
  }

  up(id) { if (id === this.id) { this.id = null; this.steer = 0; } }

  sample() {
    const input = { press: this.edge, held: this.id !== null, swipe: this.kick, flick: this.flick, steer: this.steer };
    this.edge = this.kick = false; this.flick = 0;
    return input;
  }
}

// ---------------------------------------------------------------- simulation

// States: MOVE, SKID, RECOVER, FALL, then WIN, LATE or REMOTE (out of HP).
class Sim {
  constructor(day, carry = {}, config) {
    const c = this.c = { ...CONFIG, ...config };
    this.legs = day.legs || null; this.leg = 0; this.walked = 0;     // streets joined by corners, and metres on earlier ones
    if (this.legs) day = this.legs[0];
    this.day = day;
    this.clock = Math.round(day.clock * c.hz) + Math.min(carry.spare || 0, c.carry_ticks);
    this.hp = carry.hp ?? 100; this.sp = carry.sp ?? 100; this.winded = false;
    this.x = this.s = this.vx = this.vs = this.heading = this.maxS = 0;
    this.state = 'MOVE'; this.st = this.tick = 0;
    this.stability = 100; this.sure = 0;
    this.hold = this.step = this.chain = 0;
    this.guide = null;          // where a flick is steering us: {lane: x} or {door: true}
    this.running = false;       // a swipe is carrying us, thumb down or not, until a tap or a hold
    this.sprintTouch = false;   // the current touch swiped, flicked or steered, so it is not a braking step
    this.dead = false;          // the current touch no longer moves us
    this.spent = false;         // the current touch may not sprint
    this.costs = [];            // what has drained stability, oldest first
    this.culprit = this.fallCulprit = null;   // the worst of those at the last skid, and at the last fall
    this.events = [];           // things that happened this tick, for sound and visuals
    this.skids = this.recovers = this.perfects = this.falls = this.swipes = this.cleans = 0;
    this.lastStep = -99; this.bought = []; this.gate = 0;
    this.crossing = null; this.crossedClean = true;
    this.closes = this.bumps = 0; this.bumped = null; this.meet();
  }

  // The obstacles of this street, where they stand before you come near. They move by the same rules every time.
  meet() {
    this.things = (this.day.obstacles || []).map(o => ({ ...o, on: false, hit: false, passed: false, x: o.kind === 'crossing' ? -o.dir * this.c.cross_edge : o.x }));
  }

  get metres() { return this.walked + this.s; }
  get speed() { return Math.hypot(this.vx, this.vs); }
  get done() { return this.state === 'WIN' || this.state === 'LATE' || this.state === 'REMOTE'; }
  get patch() { return this.day.ice.find(p => p.s0 <= this.s && this.s <= p.s1) || null; }
  get ice() { const p = this.patch; return !!p && p.x0 <= this.x && this.x <= p.x1; }
  get slush() { const p = this.patch; return !!p && !(p.x0 <= this.x && this.x <= p.x1); }
  get limping() { return this.hp < this.c.limp_hp; }
  get left() { return Math.max(this.clock - this.tick, 0); }
  get carry() { return { hp: this.hp, sp: this.sp, spare: Math.min(this.left, this.c.carry_ticks) }; }

  go(state) { this.state = state; this.st = 0; }
  setSpeed(v) { const now = this.speed, k = now > 1e-9 ? v / now : 0; this.vx *= k; this.vs *= k; }

  // The vending machine within reach, or undefined. Each one sells once.
  get machine() { return this.day.vending.find(s => Math.abs(this.s - s) <= this.c.buy_reach && !this.bought.includes(s)); }
  get canBuy() { return this.state === 'MOVE' && this.machine !== undefined; }

  topSpeed() {
    const v = this.c.run_speed[Math.min(this.chain, this.c.run_speed.length) - 1];
    return this.limping ? Math.min(v, this.c.limp_speed) : v;
  }

  // Lose stability and remember why. `cost` is the full price even if the floor absorbs some of it.
  drain(why, cost, floor = 0) {
    this.stability = Math.max(this.stability - cost, Math.min(floor, this.stability));
    const last = this.costs[this.costs.length - 1];
    if (last && last.kind === why.kind && last.n === why.n) last.cost += cost;
    else this.costs.push({ ...why, cost });
  }

  // Getting stability back also forgives the oldest mistakes.
  regain(amount) {
    this.stability = Math.min(this.stability + amount, 100);
    if (this.stability === 100) this.costs = [];
    while (amount > 0 && this.costs.length) {
      const c = this.costs[0], used = Math.min(c.cost, amount);
      c.cost -= used; amount -= used;
      if (c.cost <= 1e-9) this.costs.shift();
    }
  }

  kick(onIce) {
    const c = this.c;
    if (this.winded) { this.events.push('winded'); return; }
    this.chain++; this.swipes++;
    this.swipeNumber = this.chain;                        // a skid on this same tick resets the chain, so remember it
    this.running = this.sprintTouch = true;
    this.step = 0;
    this.sp = Math.max(this.sp - c.sp_swipe, 0);
    const cost = c.swipe_cost[Math.min(this.chain, c.swipe_cost.length) - 1] * (onIce ? c.swipe_cost_ice : 1);
    this.drain({ kind: 'swipe', n: this.chain }, cost, onIce ? 0 : c.swipe_floor);
    this.events.push('swipe');
  }

  // A sideways flick. Next to the door, or past it, it turns you in. Anywhere else it moves you over one lane.
  turnTo(side) {
    const c = this.c, d = this.day, from = d.door - (d.corner ? c.corner_reach : c.door_reach);
    if (this.s > d.door_s1 || (this.s > from && side === d.side)) this.guide = { door: true };
    else {
      const now = this.guide && this.guide.lane !== undefined ? this.guide.lane : Math.abs(this.x) < c.lane / 2 ? 0 : Math.sign(this.x) * c.lane;
      this.guide = { lane: clamp(now + side * c.lane, -c.lane, c.lane) };
    }
    if (this.running) this.sprintTouch = true;
    this.events.push('flick');
  }

  get inFront() { return this.day.door_s0 + 0.2 <= this.s && this.s <= this.day.door_s1 - 0.2; }

  // The way to face to follow the guide.
  get aim() {
    const c = this.c, d = this.day;
    if (this.guide.door) {
      return Math.atan2(d.side * (c.half_width + (this.inFront ? 1 : 0)) - this.x, d.door - this.s);
    }
    return Math.atan2(this.guide.lane - this.x, Math.max(c.lane_ahead_min, this.speed * c.lane_ahead));
  }

  skid(onIce) {
    // Only a swipe or a turn is a decision worth naming. On a tie, blame the latest.
    let worst = null;
    for (const k of this.costs) if (k.kind !== 'speed' && (!worst || k.cost >= worst.cost)) worst = k;
    this.culprit = { kind: worst ? worst.kind : 'speed', n: worst ? worst.n || 0 : 0, ice: onIce };
    if (worst && worst.name) this.culprit.name = worst.name;
    this.skidSpeed = this.speed;
    this.skids++; this.step = 0; this.chain = 0;
    this.running = this.sprintTouch = false;
    this.dead = this.spent = true; this.guide = null;
    this.events.push('skid');
    this.go('SKID');
  }

  fall(how) {
    const c = this.c, k = clamp((this.skidSpeed - c.walk_speed) / (c.run_speed[2] - c.walk_speed), 0, 1);
    this.how = how;             // 'early' or 'late'
    this.fallCulprit = this.culprit;
    this.falls++;
    this.hp = Math.max(this.hp - (c.fall_hp[0] + (c.fall_hp[1] - c.fall_hp[0]) * k), 0);
    this.events.push('fall');
    this.go(this.hp <= 0 ? 'REMOTE' : 'FALL');
  }

  update(input) {
    if (this.done) return;
    const c = this.c, dt = 1 / c.hz;
    this.tick++; this.st++; this.events = [];
    if (input.press) { this.dead = this.spent = false; this.hold = 0; }
    if (input.buy && this.canBuy) {
      this.bought.push(this.machine); this.running = false; this.dead = this.spent = true; this.step = 0;
      this.events.push('buy'); this.go('BUY');
    }
    const held = input.held && !this.dead;
    this.hold = held ? this.hold + 1 : 0;

    if (this.state === 'MOVE') this.move(input, held, dt);
    else if (this.state === 'SKID') this.slide(input, dt);
    else if (this.state === 'RECOVER') { if (this.st >= c.recover_ticks) this.stand(); }
    else if (this.state === 'BUY') {
      this.setSpeed(Math.max(this.speed - c.brake_step * 2 * dt, 0));
      if (this.st >= c.buy_ticks) { this.sp = Math.min(this.sp + c.buy_sp, 100); this.winded = false; this.chain = 0; this.events.push('bought'); this.go('MOVE'); }
    }
    else if (this.state === 'FALL') {
      if (input.press) this.spent = true;
      this.setSpeed(Math.max(this.speed - (this.ice ? c.fall_decel_ice : c.fall_decel) * dt, 0));
      if (this.st >= c.fall_ticks) { this.vx = this.vs = 0; this.stand(); }
    }
    if (this.state === 'REMOTE') return;
    this.breathe(dt);
    this.travel(dt);
    if (!this.done && this.tick >= this.clock) this.go('LATE');
  }

  // Back on your feet after a recovery or a fall.
  stand() {
    this.stability = Math.max(this.stability, this.c.recover_stability);
    this.costs = []; this.hold = 0; this.sure = this.c.sure_foot_ticks;
    this.go('MOVE');
  }

  move(input, held, dt) {
    const c = this.c, ice = this.ice, slush = this.slush;
    let v = this.speed;
    if (input.press) {
      if (ice && this.tick - this.lastStep < c.mash_ticks) this.drain({ kind: 'mash' }, c.mash_cost);
      this.lastStep = this.tick;
      this.step = c.step_ticks; this.sprintTouch = false; this.events.push('step');
    }
    if (input.swipe && !this.spent) this.kick(ice);
    if (input.flick && !this.spent) this.turnTo(input.flick);

    // Is a sprint still carrying us?
    if (this.running) {
      if (held && input.steer) this.sprintTouch = true;
      if (!this.sprintTouch && (!held || this.hold > c.swipe_wait_ticks)) this.running = false;   // it was a step or a walk after all
    }
    // Turned in and missed: you stop running and walk back to the door.
    if (this.guide && this.guide.door && (this.s > this.day.door_s1 || Math.abs(this.x) >= c.half_width && !this.inFront)) this.running = false;
    if (this.winded) this.running = false;
    if (!this.running && v <= c.chain_reset_speed) this.chain = 0;

    // Your view turns at once.
    let turned = 0;
    const rate = (c.turn_slow + (c.turn_fast - c.turn_slow) * Math.min(v / c.run_speed[2], 1)) * RAD * dt;
    if (held && input.steer) { this.guide = null; turned = rate * input.steer; }
    else if (this.guide) turned = clamp(wrap(this.aim - this.heading), -rate, rate);
    this.heading += turned;

    // Speed
    const dir = v > 0.05 ? Math.atan2(this.vx, this.vs) : this.heading;
    let walking = false;
    if (this.running) v = toward(v, this.topSpeed(), (v < this.topSpeed() ? c.run_accel : c.brake) * dt);
    else if ((held && this.hold > c.hold_ticks) || (this.guide && this.guide.door)) {   // a flick at the door also walks you in
      walking = true; this.step = 0;
      v = Math.max(v, Math.min(c.walk_start, c.walk_speed));
      v = toward(v, c.walk_speed, (v < c.walk_speed ? c.walk_accel : ice ? c.brake_ice : c.brake) * dt);
    } else if (this.step > 0) {
      this.step--;
      v = toward(v, c.step_speed, (v < c.step_speed ? c.step_accel : ice ? c.brake_step_ice : c.brake_step) * dt);
    } else v = toward(v, 0, (ice ? c.brake_ice : c.brake) * dt);
    if (slush && v > c.slush_speed) v = Math.max(c.slush_speed, this.speed - c.brake_slush * dt);

    // Momentum follows your view as fast as your shoes can grip. Facing backwards, you stop first and then go.
    const off = wrap(this.heading - dir), backwards = Math.abs(off) > Math.PI / 2 && this.speed > 0.3;
    if (backwards) v = Math.min(v, Math.max(this.speed - (ice ? c.brake_ice : c.brake) * dt, 0));
    const bend = (ice ? c.side_grip_ice : c.side_grip) / Math.max(v, 0.5) * dt;
    const d = backwards ? dir : this.speed <= 0.3 ? this.heading : dir + clamp(off, -bend, bend);
    this.vx = v * Math.sin(d); this.vs = v * Math.cos(d);

    // Stability
    if (turned && v > c.turn_free_speed)
      this.drain({ kind: 'turn' }, c.turn_cost * Math.abs(turned) * (v - c.turn_free_speed) * (ice ? c.turn_cost_ice : 1));
    if (ice) { if (v > c.ice_free_speed) this.drain({ kind: 'speed' }, c.ice_cost * (v - c.ice_free_speed) * dt); }
    else if (this.step > 0) this.regain(c.regain_step * dt);
    else if (!this.running && (walking ? v <= c.walk_speed + 0.1 : v < 0.5)) this.regain(c.regain_walk * dt);

    if (this.sure > 0) this.sure--;
    else if (this.stability < (ice ? c.slip_ice : c.slip_dry) && v > 0.5) this.skid(ice);
  }

  slide(input, dt) {
    const c = this.c;
    this.setSpeed(Math.max(this.speed - c.skid_decel * dt, 0));
    if (input.press) {
      this.spent = true;                                  // this touch is the attempt, even if it becomes a swipe
      if (this.st <= c.skid_grace_ticks) this.dead = true;
      else if (this.st < c.skid_open) return this.fall('early');
      else if (this.st <= c.skid_close) {
        this.setSpeed(Math.min(this.speed * c.recover_keep, c.walk_speed));
        this.heading = wrap(this.heading);
        this.recovers++; this.events.push('recover');
        if (Math.abs(this.st - (c.skid_open + c.skid_close) / 2) <= c.perfect_ticks) { this.perfects++; this.sp = Math.min(this.sp + c.perfect_sp, 100); this.events.push('perfect'); }
        return this.go('RECOVER');
      }
    }
    if (this.st === c.skid_open) this.events.push('window');
    if (this.st > c.skid_close) this.fall('late');
  }

  breathe(dt) {
    const c = this.c;
    if (this.state === 'MOVE' && this.running) {
      this.sp = Math.max(this.sp - c.sp_drain * dt, 0);
      if (this.sp === 0 && !this.winded) { this.winded = true; this.running = false; this.events.push('winded'); }
    } else if (this.speed <= c.walk_speed + 0.1) this.sp = Math.min(this.sp + c.sp_regen * dt, 100);
    if (this.winded && this.sp >= c.sp_ready) this.winded = false;
  }

  // Crossing a whole patch without a skid is a clean crossing. Each patch counts once.
  watchThings(dt) {
    const c = this.c;
    for (const t of this.things) {
      const ahead = t.s - this.s;
      const from = { crossing: c.cross_trigger, sliding: c.slide_trigger, stopping: c.stroll_trigger }[t.kind];
      if (!t.on && ahead < from) { t.on = true; if (t.kind !== 'stopping') this.events.push('coming'); }
      if (t.kind === 'stopping' && t.on && !t.photo) { if (ahead < c.photo_gap || t.hit) { t.photo = true; this.events.push('photo'); } else t.s += c.stroll_speed * dt; }
      else if (t.on && !t.hit && t.kind !== 'stopping') { if (t.kind === 'crossing') t.x = t.dir > 0 ? Math.min(t.x + c.cross_speed * dt, c.cross_edge) : Math.max(t.x - c.cross_speed * dt, -c.cross_edge); else t.s -= c.slide_speed * dt; }
      const room = Math.abs(t.x - this.x) - t.half - c.body;
      if (this.state === 'MOVE' && !t.hit && !t.passed && room < 0 && Math.abs(ahead) < c.bump_reach) this.bump(t);
      if (!t.passed && ahead < -c.bump_reach) {
        t.passed = true;
        if (!t.hit && this.state === 'MOVE' && room < c.close_call && this.speed > c.bump_speed) { this.closes++; this.events.push('close'); }
      }
    }
  }
  bump(t) {
    t.hit = true; this.bumps++; this.bumped = t; this.events.push('bump');
    if (this.speed > this.c.bump_speed) { this.costs.push({ kind: 'bump', name: t.name, cost: 1e6 }); this.skid(this.ice); }
    else { this.setSpeed(this.speed * 0.2); this.running = false; this.step = 0; }
  }

  watchIce() {
    const p = this.patch;
    if (p && this.crossing !== p) { this.crossing = p; this.crossedClean = true; }
    if (this.crossing && (this.state === 'SKID' || this.state === 'FALL')) this.crossedClean = false;
    if (this.crossing && this.s > this.crossing.s1) {
      const n = this.day.ice.indexOf(this.crossing);
      if (this.crossedClean && n > (this.lastCrossed ?? -1)) { this.cleans++; this.events.push('clean'); }
      this.lastCrossed = Math.max(n, this.lastCrossed ?? -1); this.crossing = null;
    }
  }

  // Time checks along the street (Sleep Deprivation): reach each one before the clock runs out to get more time.
  checkTime() {
    const g = this.day.gates && this.day.gates[this.gate];
    if (!g || this.s < g.s) return;
    this.clock = this.tick + Math.round(g.clock * this.c.hz) + Math.min(this.left, this.c.gate_carry_ticks);
    this.gate++;
    this.events.push('gate'); if (this.state === 'SKID') this.events.push('gate-skid');
  }

  // Into the next street. Its axis starts at the middle of the corner, so nothing jumps: only the names of the directions change.
  turnCorner() {
    const c = this.c, d = this.day, k = d.side, { x, s, vx, vs } = this;
    this.walked += d.door; this.day = this.legs[++this.leg];
    this.s = k * x; this.x = clamp(-k * (s - d.door), -c.half_width, c.half_width);
    this.vs = k * vx; this.vx = -k * vs; this.heading = wrap(this.heading - k * Math.PI / 2);
    this.legAt = this.tick; this.maxS = this.s; this.crossing = null; this.lastCrossed = -1; this.bought = []; this.meet();
    if (this.guide || this.running) this.guide = { lane: Math.abs(this.x) < c.lane / 2 ? 0 : Math.sign(this.x) * c.lane };
    if (this.day.clock) this.clock = this.tick + Math.round(this.day.clock * c.hz) + Math.min(this.left, c.gate_carry_ticks);   // an errand has one clock for the whole way
    this.sp = Math.min(this.sp + c.corner_sp, 100);
    this.events.push('corner'); if (this.running && this.speed > c.sweep_speed) this.events.push('sweep');
  }

  travel(dt) {
    const w = this.c.half_width, d = this.day, wasInDoorway = this.x * d.side > w;
    this.x += this.vx * dt; this.s += this.vs * dt;
    this.maxS = Math.max(this.maxS, this.s);
    this.watchIce();
    this.watchThings(dt);
    this.checkTime();
    // The door beats the clock, even on your back.
    const inside = this.x * d.side - w;
    if (wasInDoorway && inside > this.c.door_catch) { this.s = clamp(this.s, d.door_s0, d.door_s1); }   // caught by the frame
    const doorway = inside > 0 && d.door_s0 <= this.s && this.s <= d.door_s1;
    if (doorway && d.corner) { this.turnCorner(); return; }
    if (doorway && inside >= this.c.door_depth) { this.go('WIN'); return; }
    if (!doorway && Math.abs(this.x) > w) {   // wall or snowbank
      this.x = Math.sign(this.x) * w; this.vx = 0;
      if (this.state === 'MOVE') {
        const v = Math.abs(this.vs), along = v > this.c.walk_speed ? 0 : this.c.walk_speed * Math.cos(this.heading);
        if (v > this.c.walk_speed || Math.sign(Math.sin(this.heading)) === Math.sign(this.x)) this.vs = toward(this.vs, along, this.c.wall_drag * dt);
      }
    }
    if (d.corner && this.s > d.end && this.vs > this.c.bonk_speed && this.state === 'MOVE') { this.running = false; this.chain = 0; this.events.push('bonk'); }
    if (this.s < 0 || this.s > d.end) { this.s = clamp(this.s, 0, d.end); this.vs = 0; }
  }
}

// "Swipe 3. On ice."
function blame(sim) {
  const k = sim.fallCulprit || sim.culprit;
  if (!k) return '';
  if (k.kind === 'bump') return `${k.name}.`;
  const what = k.kind === 'swipe' ? `Swipe ${k.n}.` : k.kind === 'turn' ? 'That turn.' : k.kind === 'mash' ? 'Panic steps.' : 'Too fast.';
  return `${what} ${k.ice ? 'On ice.' : 'On dry ground.'}`;
}

// "2 metres from the door"
function distance(sim) {
  const m = Math.max(1, Math.round(Math.abs(sim.day.door - sim.s)));
  return `${m} metre${m === 1 ? '' : 's'} ${sim.s > sim.day.door_s1 ? 'past' : 'from'} the door`;
}

return { CONFIG, WEEK, DAYS, makeDay, makeLeg, Gestures, Sim, blame, distance };
})();
if (typeof module !== 'undefined') module.exports = Late;
