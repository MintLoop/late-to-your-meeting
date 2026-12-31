// What the wiring map is told about the game, what the small layer may choose, and the thumb that carries it out.
const { Sim, CONFIG: C } = require('../../sim.js'), { course, blocks } = require('../../modes.js'), PIECES = require('../../pieces.js');
const MOVES = ['run', 'step', 'left', 'right', 'tap', 'wait'];
const CHANNELS = ['turn_left', 'turn_right', 'ice_ahead', 'on_ice', 'clear_road', 'speed', 'block_left', 'block_middle', 'block_right', 'lane_left', 'lane_right', 'tap_now'];
const RACE = { id: 'fly', name: 'Smarter Than a Fly', from: 'Fruit stand', to: 'mart', look: 2, line: 'There was sugar at the end. That was enough.', routes: { A: { style: 'winding', legs: [
  { door: 28, side: 1, ice: [[9, 11, 'left']] }, { door: 32, side: -1, ice: [[19, 21, 'right']], obstacles: [['still', 11, 0]] }, { door: 30, side: -1, ice: [[10, 12, 'left']], obstacles: [['still', 20, 0]] }] } } };
const ramp = (v, from, to) => Math.max(0, Math.min(1, (v - from) / (to - from)));
// Only what a player could see: how close things are, which lane, how fast, and the recovery ring. In spikes per second, 0 to 200.
function senses(m) {
  const d = m.day, v = Math.max(m.speed, 1), next = d.ice.find(p => p.s1 > m.s), gap = next ? next.s0 - m.s : 99, on = gap <= 0, left = d.door - m.s, near = ramp(5.5 - left, 0, 2.5), r = new Float32Array(12);
  r[0] = d.side < 0 ? near : 0; r[1] = d.side > 0 ? near : 0; r[2] = on ? 0 : ramp(1.1 - gap / v, 0, 0.7); r[3] = on ? 1 : 0; r[4] = ramp(gap, 2, 6); r[5] = m.speed / 5;
  for (const t of m.things) { const ahead = t.s - m.s; if (t.hit || t.passed || ahead < 0 || ahead > 7) continue; const k = ramp(7 - ahead, 0, 4); [-1.1, 0, 1.1].forEach((x, i) => { if (Math.abs(t.x - x) < t.half + C.body + 0.1) r[6 + i] = Math.max(r[6 + i], k); }); }
  r[9] = ramp(-m.x, 0.2, 1); r[10] = ramp(m.x, 0.2, 1); r[11] = m.state === 'SKID' && m.st >= 33 ? 1 : 0;
  return r.map(q => q * 200);
}
// The teacher: plain rules. It never drives the finished ghost, it only says what it would have done.
function teacher(m) {
  if (m.state === 'SKID') return m.st >= 35 ? 4 : 5;
  if (m.state !== 'MOVE') return 5;
  const d = m.day, v = m.speed, next = d.ice.find(p => p.s1 > m.s), gap = next ? next.s0 - m.s : 99, left = d.door - m.s;
  if (gap < Math.max(v * v - 1.8, 0) / (2 * C.brake_step) + v * 0.14) return 1;
  if (left < 3.1) return d.side < 0 ? 2 : 3;
  for (const t of m.things) { const ahead = t.s - m.s; if (t.hit || t.passed || ahead < -0.3 || ahead > 6) continue; const aim = m.guide && m.guide.lane !== undefined ? m.guide.lane : m.x; if (Math.abs(t.x - aim) < t.half + C.body + 0.1) return aim <= t.x ? (aim > -1 ? 2 : 3) : (aim < 1 ? 3 : 2); }
  return 0;
}
// A thumb turns a choice into touches. It is as slow as a real one.
class Thumb {
  constructor() { this.age = 99; this.kind = null; this.cool = 0; }
  act(m, move) {
    const none = { press: false, held: false, swipe: false, flick: 0, steer: 0 }; this.age++; this.cool--;
    if (this.kind === 'swipe') { if (this.age === 3) return { ...none, held: true, swipe: true }; if (this.age < 6) return { ...none, held: true }; this.kind = null; this.cool = 4; }
    if (this.kind === 'flick') { if (this.age === 3) return { ...none, held: true, flick: this.dir }; if (this.age < 5) return { ...none, held: true }; this.kind = null; this.cool = 14; }
    if (this.cool > 0 && move !== 4) return none;
    const start = (kind, cool = 0) => { this.kind = kind; this.age = 0; this.cool = cool; return { ...none, press: true, held: true }; };
    if (move === 0) return m.chain < 2 && m.state === 'MOVE' && !m.winded ? start('swipe') : none;
    if (move === 1) { this.kind = null; this.age = 0; this.cool = 19; return { ...none, press: true }; }
    if (move === 2 || move === 3) { this.dir = move === 2 ? -1 : 1; return start('flick'); }
    if (move === 4 && this.cool <= 0) { this.cool = 30; return { ...none, press: true }; }
    return none;
  }
}
// Practice streets: three Arcade streets in a row, never the race itself.
function practice(seed) { const legs = blocks(seed + 5000, PIECES).legs.slice(4 + seed % 9, 7 + seed % 9).map((l, i) => ({ ...l, clock: i ? 0 : 60, obstacles: l.obstacles.filter(o => o.kind === 'still').slice(0, 1) })); const last = legs[2]; legs[2] = { ...last, corner: false, door_s0: last.door - 1, door_s1: last.door + 1, end: last.door + 11, place: 'mart' }; return { ...legs[0], legs }; }
const race = () => { const c = course(RACE); c.legs[0] = { ...c.legs[0], clock: 60 }; return { ...c.legs[0], legs: c.legs }; };
module.exports = { Sim, MOVES, CHANNELS, RACE, senses, teacher, Thumb, practice, race };
if (require.main === module) for (const [n, c] of [['race', race()], ...[0, 1, 2, 3, 4, 5].map(i => ['practice ' + i, practice(i)])]) { const m = new Sim(c), t = new Thumb(); while (!m.done) m.update(t.act(m, teacher(m))); console.log(n, m.state, (m.tick / 60).toFixed(2), 'skids', m.skids, 'bumps', m.bumps, 'falls', m.falls); }
