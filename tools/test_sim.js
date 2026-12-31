// Movement rules, one test or more per gesture rule in docs/V2_DECISIONS.md.  Run: node --test tools/test_sim.js
const test = require('node:test'), assert = require('node:assert/strict');
const { CONFIG: C, DAYS, makeLeg, Gestures, Sim, blame, distance } = require('../sim.js');

const DRY = { name: 'dry', clock: 60, door: 500, side: -1, vending: [], door_s0: 499, door_s1: 501, end: 600, ice: [] };
const ICE = { ...DRY, ice: [{ s0: 0, s1: 600, x0: -1.5, x1: 1.5 }] };
const idle = { press: false, held: false, swipe: false, flick: 0, steer: 0 };
const press = { ...idle, press: true, held: true }, held = { ...idle, held: true }, swipe = { ...held, swipe: true };
const run = (m, input, n) => { for (let i = 0; i < n; i++) m.update(input); return m; };
// Touch down, flick up 3 ticks later, keep holding for n more.
const sprint = (m, n = 3) => { m.update(press); run(m, held, 3); m.update(swipe); return run(m, held, n); };
const skidding = (speed = 4) => {
  const m = new Sim(ICE); m.vs = speed; m.stability = 61; m.update(press);
  while (m.state === 'MOVE') m.update(held);
  assert.equal(m.state, 'SKID'); return m;
};

test('rule 1: touch-down starts a step on the same tick', () => {
  const m = new Sim(DRY); m.update(press);
  assert.ok(m.speed > 0); assert.ok(m.events.includes('step'));
  run(m, idle, 90); assert.equal(m.speed, 0); assert.ok(m.s > 0.3 && m.s < 0.8, `one step went ${m.s} m`);
});
test('rule 1: held 0.18 s becomes a walk', () => {
  const m = new Sim(DRY); m.update(press); run(m, held, 120);
  assert.equal(m.speed, C.walk_speed); assert.equal(m.running, false);
});
test('rule 1: swipe upgrades to a sprint, and holding keeps it', () => {
  const m = sprint(new Sim(DRY), 120);
  assert.ok(m.running); assert.ok(Math.abs(m.speed - C.run_speed[0]) < 1e-9);
});

test('rule 2: needs 30 px up within 0.2 s, more vertical than horizontal', () => {
  const flick = (dx, dy, ms) => { const g = new Gestures(); g.down(1, 100, 500, 0); g.move(1, 100 + dx, 500 - dy, ms); return g.sample().swipe; };
  assert.equal(flick(0, 30, 190), true);
  assert.equal(flick(0, 29, 100), false);
  assert.equal(flick(40, 35, 100), false);
  assert.equal(flick(0, -60, 100), false);
  const g = new Gestures(); g.down(1, 100, 500, 0);
  for (let i = 1; i <= 20; i++) { g.move(1, 100, 500 - i * 3, i * 40); assert.equal(g.sample().swipe, false, 'slow creep is not a swipe'); }
});
test('rule 2: fires once per touch', () => {
  const g = new Gestures(); let n = 0; g.down(1, 100, 700, 0);
  for (let i = 1; i <= 20; i++) { g.move(1, 100, 700 - i * 20, i * 16); n += g.sample().swipe; }
  assert.equal(n, 1);
  g.up(1); g.down(2, 100, 700, 500); g.move(2, 100, 640, 540); assert.equal(g.sample().swipe, true, 'a new touch can fire again');
});
test('rule 2: a tap that starts and ends between two ticks still counts', () => {
  const g = new Gestures(); g.down(1, 0, 0, 0); g.up(1);
  assert.deepEqual(g.sample(), { ...idle, press: true });
  assert.equal(g.sample().press, false);
});
test('rule 2: second finger is ignored', () => {
  const g = new Gestures(); g.down(1, 0, 500, 0); g.sample(); g.down(2, 0, 500, 10); g.move(2, 0, 400, 30);
  assert.deepEqual(g.sample(), held);
});

test('rule 3: steering origin resets after a swipe', () => {
  const g = new Gestures(); g.down(1, 100, 500, 0);
  g.move(1, 112, 485, 30); assert.equal(g.sample().steer, 0, 'no turn while flicking');
  g.move(1, 125, 440, 60); const i = g.sample(); assert.equal(i.swipe, true); assert.equal(i.steer, 0);
  g.move(1, 125, 430, 90); assert.equal(g.sample().steer, 0);
  g.move(1, 160, 430, 500); assert.equal(g.sample().steer, 0.5, 'measured from where the thumb was when it fired');
});

test('rule 4: a swipe keeps you running with the thumb off the screen; a tap or a hold ends it', () => {
  const go = () => run(sprint(new Sim(DRY), 5), idle, 180), v = C.run_speed[0];
  assert.equal(go().speed, v);
  const tap = go(); tap.update(press); run(tap, idle, 20); assert.equal(tap.running, false); assert.ok(tap.speed < v);
  const hold = go(); hold.update(press); run(hold, held, 60); assert.equal(hold.running, false); assert.ok(Math.abs(hold.speed - C.walk_speed) < 0.01);
  const drag = go(); drag.update(press); run(drag, { ...held, steer: 0.3 }, 60); assert.ok(drag.running, 'steering does not slow you down');
});
test('flick: 40 px sideways and quick, once per touch; a slow drag steers instead', () => {
  const g = new Gestures(); g.down(1, 200, 500, 0); g.move(1, 155, 495, 80); assert.equal(g.sample().flick, -1);
  g.move(1, 100, 495, 120); assert.equal(g.sample().flick, 0);
  const slow = new Gestures(); slow.down(1, 200, 500, 0);
  for (let i = 1; i <= 20; i++) { slow.move(1, 200 + i * 3, 500, i * 40); assert.equal(slow.sample().flick, 0); }
  assert.ok(slow.steer > 0.5);
  const up = new Gestures(); up.down(1, 200, 500, 0); up.move(1, 230, 440, 80); const i = up.sample(); assert.equal(i.swipe, true); assert.equal(i.flick, 0);
});
test('flick: mid-street it moves you over one lane and straightens you out, at any speed', () => {
  for (const n of [0, 1, 3]) for (const side of [-1, 1]) {
    const m = new Sim(DRY); m.update(press); for (let i = 0; i < n; i++) { sprint(m, 6); run(m, idle, 4); }
    const flick = { ...held, flick: side }; if (!n) run(m, held, 60); else run(m, idle, 60);
    m.update(flick); run(m, n ? idle : held, 240);
    assert.ok(Math.abs(m.x - side * C.lane) < 0.12, `swipes ${n}: x ${m.x}`); assert.ok(Math.abs(m.heading) < 0.1); assert.equal(m.skids, 0);
  }
});
test('flick: one flick near the door walks you in, from before it, beside it or past it', () => {
  for (const side of [-1, 1]) for (const from of [-3, -2, -1, 0, 1, 3, 6, 9]) for (const x of [-1.1, 0, 1.1]) {
    const m = new Sim({ ...DRY, side, door: 100, door_s0: 99, door_s1: 101, end: 111 }); m.s = 100 + from; m.x = x; m.vs = C.walk_speed;
    m.update({ ...press, flick: side }); run(m, idle, 720);
    assert.equal(m.state, 'WIN', `side ${side}, ${from} m, x ${x}: stopped at ${m.x.toFixed(2)}, ${m.s.toFixed(2)}`);
  }
});
test('flick: at full speed it does not save you from sliding past the door', () => {
  const m = new Sim({ ...DRY, door: 100, door_s0: 99, door_s1: 101, end: 111 }); m.s = 99; m.vs = 5; m.chain = 3; m.running = m.sprintTouch = true;
  m.update({ ...held, flick: -1 }); while (!m.done && m.tick < 60) m.update(idle); assert.ok(m.maxS > 101);
  while (!m.done && m.tick < 600) m.update(m.state === 'SKID' && m.st === 39 ? press : idle);
  assert.equal(m.state, 'WIN', 'but you do walk back');
});
test('flick: at a jog, flicking 1.2 to 3.6 m early sweeps you straight in', () => {
  for (let back = 3.6; back > 1.2; back -= 0.4) {
    const m = new Sim({ ...DRY, door: 100, door_s0: 99, door_s1: 101, end: 111 }); m.s = 100 - back; m.vs = C.run_speed[0]; m.chain = 1; m.running = m.sprintTouch = true;
    m.update({ ...held, flick: -1 }); while (!m.done && m.tick < 120) m.update(idle); assert.equal(m.state, 'WIN', `${back} m`); assert.ok(m.maxS < 101);
  }
});
test('rule 4: swipes chain through 3.2, 4.2 and 5.0 m/s and get less stable', () => {
  const m = new Sim(DRY), seen = [];
  for (let i = 0; i < 3; i++) { sprint(m, 20); seen.push([m.speed, m.stability]); run(m, idle, 6); }
  assert.deepEqual(seen.map(s => +s[0].toFixed(1)), C.run_speed);
  assert.ok(seen[0][1] > seen[1][1] && seen[1][1] > seen[2][1]);
});
test('rule 4: a tap while running is a planted step that brakes', () => {
  const m = sprint(new Sim(DRY), 30); run(m, idle, 4); m.update(press); run(m, idle, 25);
  assert.equal(m.running, false); assert.ok(m.speed < 1.8, `still ${m.speed}`);
});

test('rule 5: the touch that caused the skid is dead', () => {
  const m = skidding(); run(m, { ...swipe, steer: 1 }, 45);
  assert.equal(m.state, 'SKID'); assert.equal(m.recovers, 0);
  run(m, held, 10); assert.equal(m.state, 'FALL'); assert.equal(m.how, 'late');
});
test('rule 5: 0.15 s grace, then early, good and late taps', () => {
  const tapAt = n => { const m = skidding(); run(m, idle, n - 1); m.update(press); return m; };
  assert.equal(tapAt(9).state, 'SKID');
  assert.equal(tapAt(10).how, 'early'); assert.equal(tapAt(26).how, 'early');
  assert.equal(tapAt(27).state, 'RECOVER'); assert.equal(tapAt(51).state, 'RECOVER');
  assert.equal(tapAt(53).falls, 1);
});
test('rule 5: a panic swipe is the one attempt and never a sprint', () => {
  const m = skidding(); run(m, idle, 11); m.update(press); assert.equal(m.state, 'FALL');
  const g = skidding(); run(g, idle, 30); g.update(press); g.update(swipe); run(g, held, 30);
  assert.equal(g.recovers, 1); assert.equal(g.swipes, 0); assert.equal(g.running, false);
});

test('rule 6: a tap on an item prompt is never a step or a recovery', () => {
  const g = new Gestures(); assert.equal(g.down(1, 10, 10, 0, true), false);
  assert.deepEqual(g.sample(), idle);
  const m = skidding(); run(m, idle, 30); m.update(g.sample()); assert.equal(m.state, 'SKID');
});

test('rule 7: a good recovery plants you at walking speed or less, past the door too', () => {
  const m = skidding(5); m.s = 550; run(m, idle, 35); m.update(press);
  assert.equal(m.state, 'RECOVER'); assert.ok(m.speed <= C.walk_speed); assert.ok(m.s > 501);
  run(m, idle, C.recover_ticks); assert.equal(m.state, 'MOVE');
});

test('steady walking and planted steps restore stability on dry ground, not on ice', () => {
  for (const [day, better] of [[DRY, true], [ICE, false]]) {
    const m = new Sim(day); m.stability = 70; m.update(press); run(m, held, 30);
    assert.equal(m.stability > 70, better);
  }
});
test('hard turns at speed cost stability; at a walk they are free', () => {
  const fast = sprint(new Sim(DRY), 20), a = fast.stability; run(fast, { ...held, steer: 1 }, 20); assert.ok(fast.stability < a);
  const slow = new Sim(DRY); slow.update(press); run(slow, { ...held, steer: 1 }, 40); assert.equal(slow.stability, 100);
});
test('momentum lags the view at a run', () => {
  const m = sprint(new Sim(DRY), 30); m.chain = 3; run(m, held, 20); run(m, { ...held, steer: 1 }, 20);
  assert.ok(m.heading - Math.atan2(m.vx, m.vs) > 0.05);
});
test('swiping alone never topples you on dry ground', () => {
  const m = new Sim(DRY); for (let i = 0; i < 10; i++) { sprint(m, 6); run(m, idle, 5); }
  assert.equal(m.skids, 0); assert.equal(m.stability, C.swipe_floor);
});
test('the wipeout names the swipe, the latest one on a tie', () => {
  const m = new Sim({ ...DRY, ice: [{ s0: 9, s1: 11, x0: -1.5, x1: 1.5 }] });
  while (m.state === 'MOVE') { sprint(m, 6); if (m.state === 'MOVE') run(m, idle, 5); }
  assert.equal(m.culprit.kind, 'swipe'); assert.equal(m.culprit.n, m.swipes);
  assert.equal(blame(m), `Swipe ${m.swipes}. On ice.`);
});
test('fall damage scales with speed; two full-speed falls end the run', () => {
  const slow = skidding(1.8); run(slow, idle, 60); assert.ok(100 - slow.hp < 28);
  const m = new Sim(ICE);
  for (let i = 0; i < 2; i++) { m.state = 'MOVE'; m.sure = 0; m.vs = 5; m.stability = 10; m.update(idle); assert.equal(m.state, 'SKID'); m.skidSpeed = 5; run(m, idle, 52); }
  assert.equal(m.hp, 0); assert.equal(m.state, 'REMOTE');
});
test('below 50 HP you limp', () => {
  const m = new Sim(DRY, { hp: 49 }); for (let i = 0; i < 3; i++) { sprint(m, 10); run(m, idle, 5); }
  assert.equal(+m.speed.toFixed(6), C.limp_speed);
});
test('out of SP: winded, no sprint until some comes back', () => {
  const m = sprint(new Sim(DRY, { sp: 7 }), 30); assert.ok(m.winded); assert.equal(m.running, false);
  sprint(m, 1); assert.equal(m.running, false);
  run(m, idle, 200); assert.equal(m.winded, false); sprint(m, 1); assert.ok(m.running);
});
test('door beats the clock on the last tick; carry is capped at 3 s', () => {
  const m = new Sim(DAYS[0], { spare: 9999 }); assert.equal(m.clock, DAYS[0].clock * 60 + 180);
  m.tick = m.clock - 1; m.x = -2.19; m.s = 28; m.vx = -2; m.heading = -Math.PI / 2; m.update(idle);
  assert.equal(m.state, 'WIN');
});
test('same inputs, same run', () => {
  const play = () => { const m = new Sim(DAYS[4]); for (let i = 0; i < 700; i++) m.update({ press: i % 23 === 0, held: i % 23 < 15, swipe: i % 23 === 4, steer: Math.sin(i / 40) }); return JSON.stringify(m); };
  assert.equal(play(), play());
});
test('distance line', () => {
  const m = new Sim(DAYS[0]); m.s = 27; assert.equal(distance(m), '1 metre from the door');
  m.s = 32; assert.equal(distance(m), '4 metres past the door');
});
test('running along the wall at full speed does not suck you through the door', () => {
  const m = new Sim(DAYS[0]); m.s = 20; m.x = -1.5; m.vs = 5; m.chain = 3; m.running = m.sprintTouch = true; m.heading = -0.2;
  while (m.s < 33 && !m.done) m.update(held);
  assert.notEqual(m.state, 'WIN');
});
test('past the door and against the wall, turning around walks you back', () => {
  for (const side of [-1, 1]) for (const heading of [2.8, -2.8]) {
    const m = new Sim(DRY); m.s = 34; m.x = 1.5 * side; m.vs = 1.7; m.heading = heading;
    m.update(press); run(m, held, 120); assert.ok(m.s < 33, `side ${side} heading ${heading}: ${m.s}`);
  }
});
test('standing still facing a wall goes nowhere', () => {
  const m = new Sim(DRY); m.s = 20; m.x = -1.5; m.heading = -Math.PI / 2; m.update(press); run(m, held, 120);
  assert.ok(Math.abs(m.s - 20) < 0.3 && m.x === -1.5);
});

test('ice: calm steps are free, panic steps cost stability and get named', () => {
  const calm = new Sim(ICE), panic = new Sim(ICE);
  for (let i = 0; i < 240; i++) { calm.update(i % 25 ? idle : press); if (panic.state === 'MOVE') panic.update(i % 8 ? idle : press); }
  assert.equal(calm.skids, 0); assert.ok(panic.skids > 0); assert.equal(blame(panic), 'Panic steps. On ice.');
});
test('coffee: only in reach, once, stops you for 0.8 s, gives 25 SP', () => {
  const m = new Sim({ ...DRY, vending: [5] }, { sp: 40 }); m.update({ ...idle, buy: true }); assert.equal(m.state, 'MOVE');
  m.s = 5; m.vs = 3; m.update({ ...idle, buy: true }); assert.equal(m.state, 'BUY');
  run(m, idle, C.buy_ticks); assert.equal(m.state, 'MOVE'); assert.ok(m.sp >= 65 && m.sp < 72); assert.equal(m.canBuy, false);
});
test('time check: resets the clock and keeps at most 1 s; missing it is late', () => {
  const day = { ...DRY, clock: 5, gates: [{ s: 10, clock: 6 }] }, m = new Sim(day); m.s = 10.1; m.update(idle);
  assert.ok(m.events.includes('gate')); assert.equal(m.left, 6 * 60 + 60);
  const slow = run(new Sim(day), idle, 301); assert.equal(slow.state, 'LATE');
});
test('clean crossings count once per patch, and not after a skid', () => {
  const day = { ...DRY, ice: [{ s0: 2, s1: 3, x0: -1.5, x1: 1.5 }] }, m = new Sim(day); let clean = 0;
  const go = n => { for (let i = 0; i < n; i++) { m.update(i % 25 ? idle : press); clean += m.events.includes('clean'); } };
  go(260); assert.equal(clean, 1); m.s = 1.5; go(200); assert.equal(clean, 1);
});
test('perfect recovery is a tap in the middle of the window', () => {
  const at = n => { const m = skidding(); run(m, idle, n - 1); m.update(press); return m.perfects; };
  assert.equal(at(39), 1); assert.equal(at(28), 0);
  const m = skidding(); m.sp = 30; run(m, idle, 38); m.update(press); assert.ok(m.sp >= 30 + C.perfect_sp, 'and it gives SP back');
});
test('a swipe that causes a skid on the same tick still knows its number', () => {
  const m = new Sim(ICE); m.vs = 4; m.stability = 70; m.chain = 1; m.running = m.sprintTouch = true;
  m.update(press); m.update(swipe);
  assert.deepEqual(m.events.filter(e => e === 'swipe' || e === 'skid'), ['swipe', 'skid']);
  assert.equal(m.swipeNumber, 2); assert.equal(m.chain, 0); assert.equal(blame(m), 'Swipe 2. On ice.');
});

// Two streets joined by a corner to the given side.
const block = side => { const legs = [side, -side, side].map(k => makeLeg({ name: 'leg', clock: 60, door: 30, side: k, ice: [] })); return { ...legs[0], legs }; };
test('corner: a flick sweeps you into the next street at a run, with nothing jumping', () => {
  for (const side of [-1, 1]) {
    const m = new Sim(block(side)); m.s = 26.4; m.vs = C.run_speed[0]; m.chain = 1; m.running = m.sprintTouch = true; m.update({ ...held, flick: side });
    let before = 0, metres = 0; while (m.leg === 0 && m.tick < 200) { before = m.speed; metres = m.metres; m.update(idle); }
    assert.equal(m.leg, 1); assert.ok(m.events.includes('corner') && m.events.includes('sweep')); assert.ok(m.running);
    assert.ok(Math.abs(m.speed - before) < 0.3); assert.ok(Math.abs(m.metres - metres) < 4); assert.ok(m.s >= 1.5 && m.s < 1.7 && Math.abs(m.x) <= 1.5);
    run(m, idle, 120); assert.ok(Math.abs(m.heading) < 0.1, 'straightened out'); assert.ok(m.s > 5);
  }
});
test('corner: gives time and SP, and the wrong way is only a lane change', () => {
  const m = new Sim(block(1), { sp: 40 }); m.s = 27; m.vs = 1.7; m.tick = 3000; m.update({ ...press, flick: 1 }); while (m.leg === 0) m.update(idle);
  assert.equal(m.left, 60 * 60 + C.gate_carry_ticks); assert.ok(m.sp >= 40 + C.corner_sp);
  const w = new Sim(block(1)); w.s = 27; w.vs = 1.7; w.update({ ...press, flick: -1 }); assert.deepEqual(w.guide, { lane: -C.lane });
});
test('corner: run straight on and you hit the snowbank, then a flick still gets you round', () => {
  const m = new Sim(block(-1)); m.s = 26; m.vs = 5; m.chain = 3; m.running = m.sprintTouch = true; let bonks = 0;
  for (let i = 0; i < 90; i++) { m.update(idle); bonks += m.events.includes('bonk'); } assert.equal(bonks, 1); assert.equal(m.leg, 0); assert.equal(m.running, false);
  m.update({ ...press, flick: -1 }); for (let i = 0; i < 240 && m.leg === 0; i++) m.update(idle); assert.equal(m.leg, 1);
});

const inTheWay = o => ({ ...DRY, obstacles: [{ name: 'Thing', half: 0.3, s: 20, x: 0, dir: 1, ...o }] });
const at = (day, x, v, s = 10) => { const m = new Sim(day); m.s = s; m.x = x; m.vs = v; m.chain = 1; m.running = m.sprintTouch = v > 2; return m; };
test('obstacles: running into one is a skid you can save, and it gets named', () => {
  const m = at(inTheWay({ kind: 'still' }), 0, 3.2); while (m.state === 'MOVE' && m.s < 30) m.update(idle);
  assert.equal(m.state, 'SKID'); assert.equal(m.bumps, 1); assert.equal(m.culprit.kind, 'bump');
  const fell = m; run(fell, idle, 60); assert.equal(blame(fell), 'Thing.');
  const s = at(inTheWay({ kind: 'still' }), 0, 3.2); while (s.state === 'MOVE') s.update(idle); run(s, idle, 38); s.update(press); assert.equal(s.recovers, 1); run(s, idle, 60); assert.equal(s.bumps, 1, 'only once');
});
test('obstacles: at a walk you only stop, another lane misses it, and passing near at a run is a close call', () => {
  const walk = at(inTheWay({ kind: 'still' }), 0, 1.7); walk.update(press); while (!walk.bumps && walk.tick < 900) walk.update(held); assert.equal(walk.skids, 0); assert.ok(walk.speed < 0.5);
  const near = run(at(inTheWay({ kind: 'still' }), 0.75, 3.2), idle, 240); assert.equal(near.bumps, 0); assert.equal(near.closes, 1);
  const wide = run(at(inTheWay({ kind: 'still', x: -0.7 }), 1.1, 3.2), idle, 240); assert.equal(wide.closes, 0); assert.equal(wide.skids, 0);
});
test('obstacles: crossing ones wait until you are near and then walk over; sliding ones come at you', () => {
  const c = at(inTheWay({ kind: 'crossing' }), 1.1, 0, 5); run(c, idle, 60); assert.equal(c.things[0].x, -C.cross_edge); c.s = 13; run(c, idle, 60); assert.ok(Math.abs(c.things[0].x + C.cross_edge - C.cross_speed) < 0.05);
  const s = at(inTheWay({ kind: 'sliding' }), 1.1, 0, 6); run(s, idle, 60); assert.ok(Math.abs(s.things[0].s - (20 - C.slide_speed)) < 0.05);
});
test('obstacles: a tourist walks ahead of you and stops for a photo when you get close', () => {
  const m = at(inTheWay({ kind: 'stopping' }), 1.1, 3.2, 5); let photos = 0, stopped = 0;
  for (let i = 0; i < 300; i++) { m.update(idle); if (m.events.includes('photo')) { photos++; stopped = m.things[0].s; assert.ok(Math.abs(stopped - m.s - C.photo_gap) < 0.2); } }
  assert.equal(photos, 1); assert.ok(stopped > 20.5); assert.equal(m.things[0].s, stopped);
});
