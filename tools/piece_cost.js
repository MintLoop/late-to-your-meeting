// How hard is a street piece? Bots run it between two clear pieces and lose some time and some skin compared with a clear street.
const { makeLeg, Sim } = require('../sim.js'), { Bot, random } = require('./bots.js');
const street = p => makeLeg({ name: 'test', clock: 60, door: 40, side: -1, ice: p.ice.map(([a, b, s]) => [14 + a, 14 + b, s]), vending: [] });
function average(p, runs) {
  let time = 0, falls = 0, skids = 0;
  for (let i = 0; i < runs; i++) { const leg = street(p), m = new Sim({ ...leg, legs: [leg, leg] }), b = new Bot('careful', random(i + 1), 0.16); while (m.leg === 0 && !m.done) m.update(b.act(m)); time += m.tick / 60; falls += m.falls; skids += m.skids; }
  return { time: time / runs, falls: falls / runs, skids: skids / runs };
}
let clear;
// Seconds lost, with a fall counted as two more. Also how fast endless swiping dies on it.
function pieceCost(p, runs = 150) {
  clear = clear || average({ ice: [] }, runs); const a = average(p, runs);
  return { cost: +(a.time - clear.time + a.falls * 2).toFixed(2), falls: +a.falls.toFixed(2), skids: +a.skids.toFixed(2) };
}
module.exports = { pieceCost };
