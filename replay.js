// Recording and replaying runs. The simulation always does the same thing with the same input, so a recording is just the input, and a
// scoreboard can play a submitted run again instead of believing the number. Works in the browser (window.Replay) and in Node.
//
// A record: { kind: 'arcade' | 'errand' | 'weekend', seed, errand, version, parts: [input, ...], picks: [...] }
//   parts  one input text per street run: a part for the whole of Arcade or an errand, one per commute in Work Week
//   picks  what was chosen each Friday in Work Week, in order
const Replay = (() => {
const node = typeof require !== 'undefined', S = node ? require('./sim.js') : Late, M = node ? require('./modes.js') : Modes, F = node ? (() => { try { return require('./fly.js'); } catch (e) { return null; } })() : window.FLY, E = [...(node ? require('./errands.js') : ERRANDS), ...(F ? [F.errand] : [])];
// Rotate through the same tested streets on every device, independent of A/B picks.
const dailyRoutes = E.filter(e => e.id !== 'fly');
function daily(now = new Date()) {
  const day = now.toISOString().slice(0, 10), n = Math.floor(now.getTime() / 86400000);
  const e = dailyRoutes[n % dailyRoutes.length];
  const route = e.routes.B && Math.floor(n / dailyRoutes.length) % 2 ? e.routes.B : e.routes.A;
  return { ...e, day, id: 'daily-' + day, name: 'Daily commute', routes: { A: route } };
}
const LIMIT = 60 * 60 * 30;                                 // half an hour of ticks is the longest run taken seriously
// One tick of input as a small number, and back. Steering is kept to 1/50, in the game as well, so both see the same.
const tidy = i => ({ press: !!i.press, held: !!i.held, swipe: !!i.swipe, flick: i.flick || 0, steer: Math.round((i.steer || 0) * 50) / 50, buy: !!i.buy });
const pack = i => (i.press ? 1 : 0) | (i.held ? 2 : 0) | (i.swipe ? 4 : 0) | (i.flick < 0 ? 8 : i.flick > 0 ? 16 : 0) | (i.buy ? 32 : 0) | (Math.round((i.steer || 0) * 50) + 50) << 6;
const open = n => ({ press: !!(n & 1), held: !!(n & 2), swipe: !!(n & 4), flick: n & 8 ? -1 : n & 16 ? 1 : 0, buy: !!(n & 32), steer: ((n >> 6) - 50) / 50 });
// Text form: value in base 36, and how often it repeats if more than once. "2cg*14.2ch"
class Tape {
  constructor() { this.out = []; this.last = null; this.n = 0; }
  add(i) { const v = pack(i); if (v === this.last) { this.n++; return; } this.flush(); this.last = v; this.n = 1; }
  flush() { if (this.last !== null) this.out.push(this.last.toString(36) + (this.n > 1 ? '*' + this.n.toString(36) : '')); this.last = null; }
  get text() { const { last, n } = this; this.flush(); const t = this.out.join('.'); this.out.pop(); this.last = last; this.n = n; if (last === null) return t; return t; }
}
function* read(text) { if (!text) return; let total = 0; for (const p of text.split('.')) { const [v, n] = p.split('*'), i = open(parseInt(v, 36)), k = n ? parseInt(n, 36) : 1; if (!(k > 0) || (total += k) > LIMIT) throw new Error('bad tape'); for (let q = 0; q < k; q++) yield i; } }
// Plays a record. Returns what it was really worth: { won, score, time, corners, yen }.
function play(r, now = new Date()) {
  if (r.kind === 'daily') {
    const e = daily(now);
    if (r.day !== e.day || !Array.isArray(r.parts) || r.parts.length !== 1 ||
        typeof r.parts[0] !== 'string' || r.parts[0].length > 100000) throw new Error('invalid daily run');
    const race = new M.Errand(e), sim = new S.Sim(race.route), tape = new Tape();
    for (const input of read(r.parts[0])) {
      if (Math.abs(input.steer) > 1 || sim.done) throw new Error('invalid daily input');
      tape.add(input);
      sim.update(input);
    }
    race.finish(sim);
    if (tape.text !== r.parts[0]) throw new Error('invalid daily tape');
    return { won: race.time !== null, time: race.time, day: e.day, yen: 0 };
  }
  const run = (sim, text, each) => { for (const i of read(text)) { if (sim.done) break; sim.update(i); if (each) each(sim); } return sim; };
  if (r.kind === 'arcade') { const a = new M.Arcade(r.seed >>> 0), m = run(new S.Sim(a.route), r.parts[0], s => a.track(s)); return { won: m.done, score: a.score, corners: a.corners, yen: m.done ? M.toYen('arcade', a.score) : 0 }; }
  if (r.kind === 'errand') { const e = E.find(q => q.id === r.errand); if (!e || !e.routes[r.version]) throw new Error('no such errand'); const x = new M.Errand(e, r.version), m = run(new S.Sim(x.route), r.parts[0]); x.finish(m); return { won: x.time !== null, time: x.time, medal: x.medal, score: 0, yen: 0 }; }
  if (r.kind === 'weekend') {
    const w = new M.Weekend(), picks = [...r.picks]; let used = 0;
    for (const part of r.parts) { if (w.phase === 'friday') { if (!w.choose(picks.shift())) throw new Error('bad pick'); } if (w.over || used++ > 400) break; const m = run(new S.Sim(w.route, w.carry), part); if (!m.done) throw new Error('unfinished street'); w.finish(m); }
    if (w.phase === 'friday' && picks.length) w.choose(picks.shift());
    return { won: w.over, score: w.score, fridays: w.fridays, yen: w.over ? M.toYen('weekend', w.score) : 0 };
  }
  throw new Error('unknown kind');
}
return { daily, tidy, Tape, read, play };
})();
if (typeof module !== 'undefined') module.exports = Replay;
