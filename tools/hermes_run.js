// Sends one level ticket to Qwen 4 through Hermes, checks what comes back, and files the receipt.
// Run: node tools/hermes_run.js LVL-001      One at a time: the Menta rules allow a single worker.
//
// The worker runs in its own git worktree. Only its one JSON file is brought back, and it is checked here with this
// repo's checker, so nothing else the worker changes can reach the game. Nothing is committed.
const fs = require('fs'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const { check, readBrief } = require('./check_level.js');
const root = path.join(__dirname, '..'), id = process.argv[2];
const MODEL = 'qwen4:35b-a3b', PROVIDER = 'ollama-core', BOARD = 'late-to-your-meeting', WORKER = 'late-to-your-meeting-level-designer';
const TRIES = 3, BUDGET = 600;
if (!/^LVL-\d{3}$/.test(id || '')) { console.error('usage: node tools/hermes_run.js LVL-001'); process.exit(2); }

const ticketFile = 'tickets/backlog/' + fs.readdirSync(root + '/tickets/backlog').find(f => f.startsWith(id + '-'));
const ticket = fs.readFileSync(path.join(root, ticketFile), 'utf8'), brief = readBrief(id), title = ticket.match(/^# (.*)/)[1];
const kanban = (...args) => execFileSync('hermes', ['kanban', '--board', BOARD, ...args], { encoding: 'utf8' });
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

if (!execFileSync('hermes', ['kanban', 'boards', 'list'], { encoding: 'utf8' }).includes(BOARD))
  execFileSync('hermes', ['kanban', 'boards', 'create', BOARD, '--name', 'Late to Your Meeting']);
const card = kanban('create', title, '--body-file', path.join(root, ticketFile), '--assignee', WORKER, '--idempotency-key', id,
  '--model', MODEL, '--provider', PROVIDER, '--created-by', 'claude-code').match(/t_[0-9a-f]+/)[0];

const tree = path.join(root, '.worktrees', id), rel = `levels/candidates/${id}.json`;
if (!fs.existsSync(tree)) git('worktree', 'add', '--detach', tree);
const mine = path.join(root, 'levels/candidates');
const others = fs.readdirSync(mine).filter(f => f.endsWith('.json') && f !== id + '.json');
for (const f of others) fs.copyFileSync(path.join(mine, f), path.join(tree, 'levels/candidates', f));

const started = new Date(), stamp = started.toISOString().replace(/[-:T]/g, '').slice(0, 14), attempts = [];
let level = null, result = null, feedback = '', blocked = '';
for (let n = 1; n <= TRIES && !(result && result.ok); n++) {
  const prompt = `You are the level designer for a browser game about hurrying over icy sidewalks to a meeting.
Work in the current directory. Read levels/README.md for the file format. Do this one ticket:

${ticket}
Create or edit only ${rel}. Then run: node tools/check_level.js ${rel}
Read every FAIL line, change the numbers, and run it again until it prints RESULT: PASS.
Hints: more time makes the bot win more often. Move the clock in steps of 0.1 to 0.3 once everything else passes.
Patches close together let a falling player slide across both, which the checker rejects.
Do not edit any other file, do not use git, and do not use the network. When it passes, reply with the final JSON and stop.
${feedback}`;
  const file = path.join(root, 'dogfood/runs', `${id}-${stamp}-try${n}.prompt.md`); fs.writeFileSync(file, prompt);
  const t0 = Date.now();
  const r = spawnSync('hermes', ['chat', '--query-file', file, '--oneshot', '-Q', '--in', tree, '-m', MODEL, '--provider', PROVIDER,
    '-t', 'file,terminal', '--max-turns', '40', '--run-budget', String(BUDGET)],
    { cwd: tree, encoding: 'utf8', timeout: (BUDGET + 60) * 1000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  fs.writeFileSync(file.replace('.prompt.md', '.log'), `exit ${r.status} ${r.signal || ''}\n${r.stdout}\n--- stderr\n${r.stderr}`);
  const seconds = Math.round((Date.now() - t0) / 1000);
  if (r.status !== 0 && !fs.existsSync(path.join(tree, rel))) {        // never reached the model: not the worker's fault
    blocked = r.stdout.trim().replace(/\s+/g, ' ') || r.stderr.trim() || `exit ${r.status}`; attempts.push({ try: n, seconds, exit: r.status, blocked });
    result = { ok: false, checks: [] }; console.log(`${id} BLOCKED: ${blocked}`); break;
  }
  try { level = JSON.parse(fs.readFileSync(path.join(tree, rel), 'utf8')); result = check(level, brief, { others: others.map(f => JSON.parse(fs.readFileSync(path.join(mine, f), 'utf8'))) }); }
  catch (e) { level = null; result = { ok: false, checks: [{ ok: false, name: 'file', detail: e.message }] }; }
  const fails = result.checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`);
  attempts.push({ try: n, seconds, exit: r.status, ok: result.ok, fails });
  console.log(`${id} try ${n}: ${result.ok ? 'PASS' : 'FAIL'} in ${seconds} s${fails.length ? ' | ' + fails.join(' | ') : ''}`);
  feedback = `\nYour previous attempt was rejected. The file held ${JSON.stringify(level)} and failed:\n- ${fails.join('\n- ')}\n`;
}

const stray = execFileSync('git', ['status', '--porcelain'], { cwd: tree, encoding: 'utf8' }).split('\n').filter(l => l && !l.includes('levels/candidates/'));
if (result.ok) fs.writeFileSync(path.join(root, rel), JSON.stringify(level, null, 1) + '\n');
const ended = new Date(), pad = v => String(v).padStart(2, '0');
const runId = `run-${started.getFullYear()}${pad(started.getMonth() + 1)}${pad(started.getDate())}-${pad(started.getHours())}${pad(started.getMinutes())}`;
const record = path.join(root, 'dogfood/runs', `${runId}-${id}.json`);
fs.writeFileSync(record, JSON.stringify({
  run_id: runId, project: 'late-to-your-meeting', ticket: { id, source: ticketFile, board_ref: card },
  started_at: started.toISOString(), ended_at: ended.toISOString(),
  wall_clock: { total_seconds: Math.round((ended - started) / 1000), execution_seconds: attempts.reduce((a, b) => a + b.seconds, 0) },
  assignment: { capability: 'level designer', supervisor: 'claude-code', worker_model: MODEL, tools_used: ['file', 'terminal'] },
  task_type: 'PRODUCT', outputs: result.ok ? [rel] : [],
  verification: result.checks.map(c => ({ check: c.name, outcome: c.ok ? 'PASS' : 'FAIL', evidence: String(c.detail) })),
  result: blocked ? 'BLOCKED' : result.ok ? 'PASS' : 'FAIL', attempts, stray_edits: stray,
}, null, 1) + '\n');
kanban('comment', card, `${blocked ? 'BLOCKED: ' + blocked : result.ok ? 'Passes the checker, waiting for bulk test and Ben' : 'Failed after ' + TRIES + ' tries'}. Record: ${path.relative(root, record)}`, '--author', 'claude-code');
if (stray.length) console.log('worker also touched (ignored):', stray.join(', '));
console.log(`${id}: ${blocked ? 'BLOCKED' : result.ok ? 'PASS' : 'FAIL'}, card ${card}`);
process.exit(result.ok ? 0 : 1);
