// Scores one level against its ticket.  Run: node tools/check_level.js levels/candidates/LVL-001.json
// Exit code 0 = every check passes. The ticket (tickets/backlog/<id>-*.md) holds the brief as a ```json block.
const fs = require('fs'), path = require('path');
const { DAYS, makeDay } = require('../sim.js'), { random, playDay } = require('./bots.js');
const root = path.join(__dirname, '..');

// How often the human-like bot (0.12 s timing error, no spare time carried in) makes the meeting.
const TIERS = { easy: [0.90, 1], medium: [0.70, 0.90], hard: [0.40, 0.70] };
const SPARE = { easy: 0.3, medium: 0.3, hard: 0.1 };   // least time a mistake-free run must have left, seconds

function readBrief(id) {
  const dir = path.join(root, 'tickets/backlog'), file = fs.readdirSync(dir).find(f => f.startsWith(id + '-'));
  if (!file) throw new Error(`no ticket for ${id}`);
  return JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8').match(/```json\n([\s\S]*?)```/)[1]);
}

const num = v => typeof v === 'number' && Number.isFinite(v);
// Metres of sidewalk, counting left and right halves separately, where two layouts disagree about ice.
function difference(a, b) {
  let n = 0;
  for (let s = 0.25; s < 34; s += 0.5) for (const x of [-1.1, 1.1]) {
    const on = d => d.ice.some(p => p.s0 <= s && s <= p.s1 && p.x0 <= x && x <= p.x1);
    n += on(a) !== on(b) ? 0.5 : 0;
  }
  return n + Math.abs(a.door - b.door);
}

function check(level, brief, { n = 1000, seed = 1, others = [] } = {}) {
  const out = [], add = (ok, name, detail) => out.push({ ok: !!ok, name, detail });
  const shape = level && typeof level.name === 'string' && level.name.length >= 3 && level.name.length <= 24 && typeof level.idea === 'string'
    && num(level.clock) && num(level.door) && level.side === -1 && Array.isArray(level.ice)
    && level.ice.every(p => Array.isArray(p) && num(p[0]) && num(p[1]) && p[0] < p[1] && (p.length === 2 || (p.length === 3 && ['left', 'right'].includes(p[2]))));
  add(shape, 'format', 'name (3 to 24 letters), idea, clock, door, side -1, ice [[start, end, "left"|"right"]]');
  if (!shape) return { ok: false, checks: out };

  const ice = level.ice, len = ice.map(p => p[1] - p[0]), gaps = ice.slice(1).map((p, i) => p[0] - ice[i][1]);
  add(level.clock >= 8 && level.clock <= 12, 'clock 8 to 12 s', level.clock);
  add(level.door >= 26 && level.door <= 31, 'door 26 to 31 m', level.door);
  add(ice.length > 0 && ice[0][0] >= 8 && ice[0][0] <= 10, 'first ice starts at 8 to 10 m', ice[0] && ice[0][0]);
  add(len.every(l => l >= 1 && l <= 4), 'each patch 1 to 4 m long', len.map(l => +l.toFixed(2)).join(', '));
  add(gaps.every(g => g >= 2), 'at least 2 m dry between patches, in order', gaps.map(g => +g.toFixed(2)).join(', ') || 'one patch');
  add(ice.length > 0 && ice[ice.length - 1][1] <= level.door + 1, 'no ice past the doorway', ice.length && ice[ice.length - 1][1]);
  const w = brief.requires || {}, within = (v, [a, b]) => v >= a - 1e-9 && v <= b + 1e-9;
  if (w.patches) add(within(ice.length, w.patches), `brief: ${w.patches.join(' to ')} patches`, ice.length);
  if (w.longest) add(within(Math.max(...len), w.longest), `brief: longest patch ${w.longest.join(' to ')} m`, +Math.max(...len).toFixed(2));
  if (w.longest_gap) add(gaps.length && within(Math.max(...gaps), w.longest_gap), `brief: longest dry stretch between patches ${w.longest_gap.join(' to ')} m`, gaps.length ? +Math.max(...gaps).toFixed(2) : 'none');
  if (w.shortest_gap) add(gaps.length && within(Math.min(...gaps), w.shortest_gap), `brief: shortest dry stretch between patches ${w.shortest_gap.join(' to ')} m`, gaps.length ? +Math.min(...gaps).toFixed(2) : 'none');
  if (w.last_ice_to_door) { const g = level.door - (ice.length ? ice[ice.length - 1][1] : 0); add(within(g, w.last_ice_to_door), `brief: last ice ends ${w.last_ice_to_door.join(' to ')} m before the middle of the door`, +g.toFixed(2)); }
  if (out.some(c => !c.ok)) return { ok: false, checks: out };

  const day = makeDay(level), late = m => (m.left / 60).toFixed(2) + ' s left';
  const near = [...DAYS, ...others.map(o => makeDay(o))].map(d => [difference(day, d), d.name]).sort((a, b) => a[0] - b[0])[0];
  add(near[0] >= 2, 'not a copy of another level (difference 2 or more)', `${near[0].toFixed(1)} from ${near[1]}`);
  const walk = playDay('walk', day, { carry: { spare: 180 } });
  add(walk.state === 'LATE', 'walking the whole way is late', walk.state);
  const careful = playDay('careful', day), left = careful.left / 60;
  add(careful.state === 'WIN' && careful.skids === 0 && left >= SPARE[brief.tier] && left <= 3, `careful bot wins with ${SPARE[brief.tier]} to 3 s left and no skid`, `${careful.state}, ${late(careful)}, ${careful.skids} skids`);
  const swipe = playDay('swipe', day), skid = swipe.log.find(e => e.includes('skid'));
  add(skid && skid[1] <= ice[0][1] + 0.1 && swipe.state !== 'WIN', 'endless swiping wipes out at the first ice', `skid at ${skid ? skid[1] : '-'} m, ${swipe.state}`);
  const clumsy = playDay('clumsy', day), kind = brief.tier === 'easy' || brief.tier === 'medium';
  const slow = { ...day, clock: 40 }, crash = playDay('clumsy', slow).tick / 60, care = playDay('careful', slow).tick / 60;
  add(crash >= care, 'crashing on purpose is not faster than care', `crash ${crash.toFixed(2)} s, care ${care.toFixed(2)} s`);
  if (kind) add(clumsy.state === 'WIN' && clumsy.falls === 1, 'one wipeout is survivable', `${clumsy.state}, ${late(clumsy)}`);

  let wins = 0, falls = 0, past = 0, back = 0;
  for (let i = 0; i < n; i++) {
    const h = playDay('careful', day, { rng: random(seed + i), sd: 0.12 }); wins += h.state === 'WIN'; falls += h.falls;
    const g = playDay('greedy', day, { rng: random(seed + i), sd: 0.12 }); if (g.maxS > day.door_s1) { past++; back += g.state === 'WIN'; }
  }
  const rate = wins / n, [lo, hi] = TIERS[brief.tier];
  add(rate >= lo && rate <= hi, `${brief.tier}: human-like bot wins ${lo * 100} to ${hi * 100}%`, (100 * rate).toFixed(1) + '%');
  add(past / n > 0.8, 'full speed into the turn slides past the door', (100 * past / n).toFixed(0) + '%');
  return { ok: out.every(c => c.ok), checks: out, stats: { human: rate, falls: falls / n, comeback: past ? back / past : 0, careful_left: +left.toFixed(2), clumsy: clumsy.state } };
}

module.exports = { check, readBrief, TIERS };

if (require.main === module) {
  const file = process.argv[2], id = path.basename(file, '.json');
  let level; try { level = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log('FAIL  not valid JSON: ' + e.message); process.exit(1); }
  const dir = path.join(root, 'levels/candidates');
  const others = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== id + '.json').map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const r = check(level, readBrief(id), { others });
  for (const c of r.checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`);
  console.log(`RESULT: ${r.ok ? 'PASS' : 'FAIL'}`);
  process.exit(r.ok ? 0 : 1);
}
