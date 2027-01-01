// Sends tickets to Qwen 4 through Hermes, checks what comes back, and files the receipts.
// Run: node tools/hermes_run.js LVL-001 [RTE-001 ...]      One worker at a time: that is a Menta rule.
//
// A ticket's ```json block names its one output file and the command that checks it. The worker runs in its own git
// worktree. Afterwards every tracked file there is restored, the check runs again, and only the output file is brought
// back, so nothing else the worker changes can reach the game. Nothing is committed.
//
// Memory: refuses to start with under half the memory free or with another model loaded, and unloads the model afterwards.
// Each try shows up in Hermes as a normal session named after the ticket. Its card is on the late-to-your-meeting board.
const fs = require('fs'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const supervisor = process.env.HERMES_SUPERVISOR || 'claude-code';
const MODEL = 'qwen4:35b-a3b', PROVIDER = 'ollama-core', PROJECT = 'late-to-your-meeting', TRIES = 3, BUDGET = 1200;
const sh = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const kanban = (...args) => sh('hermes', ['kanban', '--board', PROJECT, ...args]);
const pad = v => String(v).padStart(2, '0');

const loaded = () => sh('ollama', ['ps']).split('\n').slice(1).map(l => l.split(/\s+/)[0]).filter(Boolean);
const freeMemory = () => +(sh('memory_pressure', ['-Q']).match(/free percentage: (\d+)/) || [0, 0])[1];
function room() {                                          // why not to start, or '' if there is room
  const others = loaded().filter(m => m !== MODEL), free = freeMemory();
  if (others.length) return `another model is loaded: ${others.join(', ')}`;
  return !loaded().length && free < 50 ? `only ${free}% of memory is free, needs 50%` : '';
}

function runTicket(id) {
  const ticketFile = 'tickets/backlog/' + fs.readdirSync(root + '/tickets/backlog').find(f => f.startsWith(id + '-'));
  const ticket = fs.readFileSync(path.join(root, ticketFile), 'utf8'), title = ticket.match(/^# (.*)/)[1];
  const spec = { output: `levels/candidates/${id}.json`, check: `node tools/check_level.js levels/candidates/${id}.json`, type: 'PRODUCT', capability: 'level designer', ...JSON.parse(ticket.match(/```json\n([\s\S]*?)```/)[1]) };
  const worker = `${PROJECT}-${spec.capability.replace(/\W+/g, '-')}`;

  if (!sh('hermes', ['kanban', 'boards', 'list']).includes(PROJECT)) sh('hermes', ['kanban', 'boards', 'create', PROJECT, '--name', 'Late to Your Meeting']);
  const card = kanban('create', title, '--body-file', path.join(root, ticketFile), '--assignee', worker, '--idempotency-key', id,
    '--model', MODEL, '--provider', PROVIDER, '--created-by', supervisor).match(/t_[0-9a-f]+/)[0];

  const tree = path.join(root, '.worktrees', id), head = sh('git', ['rev-parse', 'HEAD']).trim();
  if (fs.existsSync(tree)) { sh('git', ['checkout', '--', '.'], tree); sh('git', ['checkout', '--detach', head], tree); } else sh('git', ['worktree', 'add', '--detach', tree]);
  const inTree = path.join(tree, spec.output);
  // Everything made so far, committed or not, so that a new set can be checked against it.
  for (const d of ['skins/candidates', 'places/candidates', 'obstacles/candidates', 'errands/candidates']) if (fs.existsSync(path.join(root, d))) { fs.mkdirSync(path.join(tree, d), { recursive: true }); for (const f of fs.readdirSync(path.join(root, d))) if (path.join(d, f) !== path.normalize(spec.output)) fs.copyFileSync(path.join(root, d, f), path.join(tree, d, f)); }
  const verify = () => {
    if (!fs.existsSync(inTree)) return { ok: false, out: `${spec.output} does not exist` };
    const r = spawnSync('sh', ['-c', spec.check], { cwd: tree, encoding: 'utf8', timeout: 180000 });
    return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() };
  };

  const started = new Date(), stamp = started.toISOString().replace(/[-:T]/g, '').slice(0, 14), attempts = [], stray = new Set();
  let result = { ok: false, out: '' }, blocked = '', note = '', feedback = '', checking = 0, lowest = 100;
  for (let n = 1; n <= TRIES && !result.ok; n++) {
    const prompt = `You are a specialist on a small browser game about hurrying over icy Sapporo sidewalks to a meeting.
Work in the current directory. README notes are in levels/README.md, the rules of movement in sim.js. Do this one ticket:

${ticket}
Create or edit only ${spec.output}. Check your work with: ${spec.check}
Write a complete first version of the file within your first few steps, even if it is wrong. The check command measures
everything for you, so do not write calculators or helper scripts of your own. Then improve it:
read every FAIL line, fix it, and run the check again until it prints RESULT: PASS.
Do not edit any other file in this directory, do not use git, and do not use the network. When it passes, reply with a
short note: what you made, anything you are unsure about, and any problem you found in the game's code.
${feedback}`;
    const file = path.join(root, 'dogfood/runs', `${id}-${stamp}-try${n}.prompt.md`); fs.writeFileSync(file, prompt);
    const t0 = Date.now();
    const r = spawnSync('hermes', ['chat', '--query-file', file, '--oneshot', '-Q', '--in', tree, '-m', MODEL, '--provider', PROVIDER,
      '-t', 'file,terminal', '--max-turns', '80', '--run-budget', String(BUDGET), '--source', 'cli'],
      { cwd: tree, encoding: 'utf8', timeout: (BUDGET + 60) * 1000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
    fs.writeFileSync(file.replace('.prompt.md', '.log'), `exit ${r.status} ${r.signal || ''}\n${r.stdout}\n--- stderr\n${r.stderr}`);
    const seconds = Math.round((Date.now() - t0) / 1000), session = (r.stderr + r.stdout).match(/session_id: (\S+)/);
    lowest = Math.min(lowest, freeMemory());
    if (session) try { sh('hermes', ['sessions', 'rename', session[1], `${title} (${stamp.slice(4, 12)}, try ${n})`]); } catch (e) { console.log('could not name the session: ' + e.message.split('\n')[0]); }
    if (r.status !== 0 && !fs.existsSync(inTree) && seconds < 60) {        // never got going: not the worker's fault
      blocked = (r.stdout.trim().replace(/\s+/g, ' ') || r.stderr.trim() || `exit ${r.status}`).slice(-400);
      attempts.push({ try: n, seconds, exit: r.status, blocked }); break;
    }
    for (const l of sh('git', ['status', '--porcelain'], tree).split('\n')) if (l && !l.endsWith(spec.output)) stray.add(l.trim());
    const made = fs.existsSync(inTree) ? fs.readFileSync(inTree) : null;      // the output may be a tracked file, so keep it while the rest is put back
    sh('git', ['checkout', '--', '.'], tree); if (made) fs.writeFileSync(inTree, made);
    const t1 = Date.now(); result = verify(); checking += (Date.now() - t1) / 1000;
    note = r.stdout.trim().slice(-1500);
    attempts.push({ try: n, seconds, exit: r.status, ok: result.ok, fails: result.out.split('\n').filter(l => /FAIL|Error|does not exist/.test(l)).slice(0, 20) });
    console.log(`${id} try ${n}: ${result.ok ? 'PASS' : 'FAIL'} in ${seconds} s`);
    feedback = `\nYour previous attempt is still in ${spec.output}. It was rejected:\n${result.out.slice(-3000)}\n`;
  }

  if (result.ok) { fs.mkdirSync(path.dirname(path.join(root, spec.output)), { recursive: true }); fs.copyFileSync(inTree, path.join(root, spec.output)); }
  const verdict = blocked ? 'BLOCKED' : result.ok ? 'PASS' : 'FAIL', ended = new Date();
  const runId = `run-${started.getFullYear()}${pad(started.getMonth() + 1)}${pad(started.getDate())}-${pad(started.getHours())}${pad(started.getMinutes())}`;
  const record = `dogfood/runs/${runId}-${id}.json`;
  fs.writeFileSync(path.join(root, record), JSON.stringify({
    run_id: runId, project: PROJECT, ticket: { id, source: ticketFile, board_ref: card },
    started_at: started.toISOString(), ended_at: ended.toISOString(),
    wall_clock: { total_seconds: Math.round((ended - started) / 1000), execution_seconds: attempts.reduce((a, b) => a + b.seconds, 0), verification_seconds: Math.round(checking) },
    assignment: { capability: spec.capability, supervisor, worker_model: MODEL, tools_used: ['file', 'terminal'] },
    task_type: spec.type, outputs: result.ok ? [spec.output] : [],
    verification: [{ check: spec.check, outcome: blocked ? 'SKIP' : result.ok ? 'PASS' : 'FAIL', evidence: result.out.slice(-1500) }],
    free_memory_after_tries_percent: lowest,
    result: verdict, attempts, stray_edits: [...stray], worker_note: note,
  }, null, 1) + '\n');
  kanban('comment', card, `${verdict}${blocked ? ': ' + blocked : ''}. Waiting for review. Record: ${record}`, '--author', supervisor);
  console.log(`${id}: ${verdict}, card ${card}${stray.size ? ', also touched (ignored): ' + [...stray].join(', ') : ''}`);
  return result.ok;
}

const NIGHT = process.argv.includes('--night'), ids = process.argv.slice(2).filter(a => a !== '--night');
if (!ids.length || ids.some(id => !/^[A-Z]{3}-\d{3}$/.test(id))) { console.error('usage: node tools/hermes_run.js LVL-001 [RTE-001 ...]'); process.exit(2); }
let good = true; const mine = !loaded().includes(MODEL);
// With --night it waits for room instead of giving up, and one bad ticket does not stop the rest.
for (const id of ids) {
  let why = room(); for (let i = 0; why && NIGHT && i < 36; i++) { console.log(`${id}: waiting, ${why}`); sh('sleep', ['300']); why = room(); }
  if (why) { console.error(`${id}: not started, ${why}`); good = false; if (NIGHT) continue; break; }
  try { good = runTicket(id) && good; } catch (e) { if (!NIGHT) throw e; console.error(`${id}: ${e.message.split('\n')[0]}`); good = false; }
}
if (mine && loaded().includes(MODEL)) sh('ollama', ['stop', MODEL]);
process.exit(good ? 0 : 1);
