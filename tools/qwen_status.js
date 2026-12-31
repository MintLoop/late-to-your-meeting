// How Qwen's queue is doing, from the run records.  Run: node tools/qwen_status.js          prints it
//   node tools/qwen_status.js watch N   waits until N more tickets are finished, or something looks wrong, then says which
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..'), runs = path.join(root, 'dogfood/runs');
function status() {
  const last = {};                                          // the LVL tickets and their records live on levels/batch-1 for (const f of fs.readdirSync(runs).filter(f => f.endsWith('.json')).sort()) try { const r = JSON.parse(fs.readFileSync(path.join(runs, f), 'utf8')); last[r.ticket.id] = { result: r.result, ended: Date.parse(r.ended_at), minutes: Math.round(r.wall_clock.total_seconds / 6) / 10 }; } catch (e) { /* being written */ }
  const tickets = fs.readdirSync(path.join(root, 'tickets/backlog')).filter(f => /^[A-Z]{3}-\d{3}-/.test(f) && !f.startsWith('LVL')).map(f => ({ id: f.slice(0, 7), title: fs.readFileSync(path.join(root, 'tickets/backlog', f), 'utf8').split('\n')[0].replace(/^# \S+ /, '') }));
  const tries = fs.readdirSync(runs).filter(f => f.endsWith('.prompt.md')).map(f => ({ id: f.slice(0, 7), n: +f.match(/try(\d)/)[1], at: fs.statSync(path.join(runs, f)).mtimeMs })).sort((a, b) => b.at - a.at)[0];
  let runner = false; try { runner = !!execFileSync('pgrep', ['-f', '^node tools/hermes_run'], { encoding: 'utf8' }); } catch (e) { /* none */ }
  const now = runner && tries && !(last[tries.id] && last[tries.id].ended > tries.at) ? { ...tries, title: (tickets.find(t => t.id === tries.id) || {}).title, minutes: Math.round((Date.now() - tries.at) / 60000) } : null;
  const done = tickets.filter(t => last[t.id] && !(now && now.id === t.id)).map(t => ({ ...t, ...last[t.id] })).sort((a, b) => b.ended - a.ended);
  return { runner, now, done, passed: done.filter(d => d.result.startsWith('PASS')).length, failed: done.filter(d => !d.result.startsWith('PASS')), waiting: tickets.filter(t => !last[t.id] && !(now && now.id === t.id)) };
}
const line = s => `${s.passed} passed, ${s.failed.length} failed, ${s.waiting.length} waiting. ${s.now ? `Now ${s.now.id} ${s.now.title}, try ${s.now.n}, ${s.now.minutes} min` : s.runner ? 'Between tickets' : 'Not running'}`;
module.exports = { status, line };
if (require.main === module) {
  if (process.argv[2] !== 'watch') { const s = status(); console.log(line(s)); for (const d of s.failed) console.log(`  ${d.result} ${d.id} ${d.title}`); process.exit(0); }
  const want = +(process.argv[3] || 12), start = Date.now(); let idle = 0;
  const say = why => { const s = status(); console.log(`${why}. ${line(s)}`); for (const d of s.done.filter(d => d.ended > start)) console.log(`  ${d.result} ${d.id} ${d.title} (${d.minutes} min)`); process.exit(0); };
  setInterval(() => { const s = status(), fresh = s.done.filter(d => d.ended > start); idle = s.runner ? 0 : idle + 1; if (!s.waiting.length && !s.now) say('Everything is done'); if (idle > 6) say('PROBLEM: the runner has stopped'); if (fresh.length >= 3 && fresh.slice(0, 3).every(d => !d.result.startsWith('PASS'))) say('PROBLEM: three failures in a row'); if (s.now && s.now.minutes > 45) say('PROBLEM: one try has taken over 45 minutes'); if (fresh.length >= want) say(`${fresh.length} more finished`); }, 30000);
}
