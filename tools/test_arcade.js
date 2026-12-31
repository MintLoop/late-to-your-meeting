// TST-002: Tests for the Arcade rules (the Arcade class and blocks() in modes.js).
// The simulation is faked with plain objects: { events, metres }.
// Run with: node --test tools/test_arcade.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { Arcade, blocks } = require('../modes.js');

const tick = (events, metres = 0) => ({ events, metres });

// ---------------------------------------------------------------- points

test('a corner pays 50', () => {
  const a = new Arcade(1);
  const before = a.points;
  const got = a.track(tick(['corner']));
  assert.equal(got, 50);
  assert.equal(a.points - before, 50);
});

test('a corner done at a run pays 25 more', () => {
  const a = new Arcade(1);
  assert.equal(a.track(tick(['corner', 'sweep'])), 75);
});

test('a clean ice crossing pays 15', () => {
  const a = new Arcade(1);
  assert.equal(a.track(tick(['clean'])), 15);
});

test('a save pays 10', () => {
  const a = new Arcade(1);
  assert.equal(a.track(tick(['recover'])), 10);
});

test('a perfect save pays 50, not 60', () => {
  const a = new Arcade(1);
  // A perfect save sends both "recover" and "perfect"; the 50 replaces the 10.
  assert.equal(a.track(tick(['recover', 'perfect'])), 50);
});

test('a quiet tick adds nothing', () => {
  const a = new Arcade(1);
  assert.equal(a.track(tick([])), 0);
  assert.equal(a.track(tick(['step'])), 0);
  assert.equal(a.points, 0);
});

test('a fall pays nothing', () => {
  const a = new Arcade(1);
  assert.equal(a.track(tick(['fall'])), 0);
  assert.equal(a.points, 0);
});

// ---------------------------------------------------------------- multiplier

test('the multiplier starts at 1', () => {
  const a = new Arcade(1);
  assert.equal(a.times, 1);
});

test('the multiplier grows by 0.25 after every corner', () => {
  const a = new Arcade(1);
  const first = a.track(tick(['corner']));
  const second = a.track(tick(['corner']));
  // After one corner the second pays more than the first, but less than double.
  assert.equal(first, 50);
  assert.ok(second > first && second < 2 * first, `second corner paid ${second}, expected between 50 and 100`);
});

test('the multiplier stops at 3', () => {
  const a = new Arcade(1);
  let last = 0;
  for (let i = 0; i < 20; i++) last = a.track(tick(['corner']));
  // 50 points at a multiplier of 3, and no further growth.
  assert.equal(last, 150);
  assert.equal(a.track(tick(['corner'])), 150);
  assert.equal(a.track(tick(['corner'])), 150);
});

test('a fall puts the multiplier back to 1', () => {
  const a = new Arcade(1);
  for (let i = 0; i < 8; i++) a.track(tick(['corner']));   // multiplier is at its cap
  assert.equal(a.track(tick(['fall'])), 0);
  assert.equal(a.track(tick(['corner'])), 50);              // back to the base price
});

// ---------------------------------------------------------------- score, corners, finish

test('score is the points plus the whole metres run', () => {
  const a = new Arcade(1);
  a.track(tick(['corner'], 40.7));
  assert.equal(a.score, 50 + 40);
  const b = new Arcade(1);
  b.track(tick(['clean'], 61));
  assert.equal(b.score, 15 + 61);
});

test('metres only move forward', () => {
  const a = new Arcade(1);
  a.track(tick(['clean'], 61));
  a.track(tick(['step'], 10));            // a lower reading must not undo the distance
  assert.equal(a.score, 15 + 61);
});

test('corners counts corners', () => {
  const a = new Arcade(1);
  a.track(tick(['corner', 'sweep']));
  a.track(tick(['clean']));
  a.track(tick(['corner']));
  assert.equal(a.corners, 2);
});

test('after finish() the run is over and nothing more counts', () => {
  const a = new Arcade(1);
  a.track(tick(['corner'], 40));
  const score = a.score;
  a.finish();
  assert.equal(a.over, true);
  assert.equal(a.track(tick(['corner', 'sweep', 'clean', 'recover'])), 0);
  assert.equal(a.track(tick(['corner'], 200)), 0);
  assert.equal(a.score, score);
  assert.equal(a.corners, 1);
});

// ---------------------------------------------------------------- seeds and streets

test('the same seed always gives the same streets', () => {
  assert.deepEqual(new Arcade(7).route, new Arcade(7).route);
  assert.deepEqual(new Arcade(12).route, new Arcade(12).route);
});

test('different seeds give different streets', () => {
  const seen = new Set();
  for (const seed of [1, 2, 3, 42, 123, 999]) {
    const route = new Arcade(seed).route;
    seen.add(JSON.stringify(route.legs.map(l => [l.side, l.door, l.ice])));
  }
  assert.ok(seen.size >= 5, `expected mostly different streets, got ${seen.size} distinct of 6 seeds`);
});

test('streets never turn the same way three times in a row', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const sides = new Arcade(seed).route.legs.map(l => l.side);
    for (let i = 0; i + 2 < sides.length; i++) {
      assert.ok(
        !(sides[i] === sides[i + 1] && sides[i + 1] === sides[i + 2]),
        `seed ${seed} turns ${sides[i]}, ${sides[i + 1]}, ${sides[i + 2]} in a row`
      );
    }
  }
});

test('later streets have more ice than the first ones', () => {
  const icePerStreet = legs => legs.reduce((t, l) => t + l.ice.reduce((u, p) => u + (p.s1 - p.s0), 0), 0) / legs.length;
  for (let seed = 1; seed <= 12; seed++) {
    const legs = new Arcade(seed).route.legs;
    const early = icePerStreet(legs.slice(0, 6));       // streets 0 to 5
    const late = icePerStreet(legs.slice(30, 61));      // streets 30 to 60
    assert.ok(late > 1.5 * early, `seed ${seed}: streets 30-60 average ${late.toFixed(2)} m of ice per street, streets 0-5 average ${early.toFixed(2)} m`);
  }
});