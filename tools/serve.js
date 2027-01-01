// Serves the game (and only the game) on the local network so a phone can open it.  Run: node tools/serve.js [port] [folder]
// Without a folder it serves the files being worked on. node tools/release.js keeps a finished copy to serve instead.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), game = path.resolve(process.argv[3] || root), port = +process.argv[2] || 8642;
const files = { '/interiors.json': ['interiors.json', 'application/json'], '/apartments.json': ['apartments.json', 'application/json'], '/NOTICES.txt': ['NOTICES.txt', 'text/plain'], '/': ['index.html', 'text/html'] };
for (const f of ['index.html', 'home.js', 'sim.js', 'pieces.js', 'kept.js', 'obstacles.js', 'errands.js', 'fly.js', 'modes.js', 'routes.js', 'themes.js', 'scenery.js', 'lines.js', 'world.js', 'skins.js', 'wardrobe.js', 'replay.js', 'gallery.js', 'lib/three.min.js', 'levels/playtest.js']) files['/' + f] = [f, f.endsWith('html') ? 'text/html' : 'text/javascript'];
// The gallery: every submitted outfit, bag and street in one answer, and a place to leave the picks.
const list = (folder, name) => { const dir = path.join(root, folder); return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => name.test(f)).sort().map(f => ({ id: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) })) : []; };
const sets = () => [...list('skins/candidates', /^SKN-\d{3}\.json$/), ...list('skins/candidates', /^BAG-\d{3}\.json$/), ...list('places/candidates', /^PLC-\d{3}\.json$/).map(p => ({ id: p.id, name: 'Streets', places: [p] })), ...list('obstacles/candidates', /^OBS-\d{3}\.json$/), ...list('errands/candidates', /^ERR-\d{3}\.json$/)];
const items = s => s.skins || s.bags || s.places || s.obstacles || s.errands;
const picksFile = path.join(root, 'skins/picks.json'), readPicks = () => fs.existsSync(picksFile) ? JSON.parse(fs.readFileSync(picksFile, 'utf8')) : {};
function savePicks(req, res) {
  const end = code => { res.writeHead(code); res.end(); };
  // Only the gallery page itself may write, and only known skins with one of two answers.
  if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return end(403);
  let body = ''; req.on('data', d => { if ((body += d).length > 20000) req.destroy(); });
  req.on('end', () => { try {
    const known = new Set(sets().flatMap(s => items(s).map(k => s.id + '/' + k.name))), sent = JSON.parse(body), picks = readPicks();   // added to what other devices picked
    for (const id of known) if (sent[id] === 'keep' || sent[id] === 'toss') picks[id] = sent[id];
    fs.writeFileSync(picksFile, JSON.stringify(picks, null, 1) + '\n'); end(204);
  } catch (e) { end(400); } });
}
// Like and dislike votes, one per line in feedback/votes.jsonl. Read them with node tools/feedback.js.
function saveVote(req, res) {
  const end = code => { res.writeHead(code); res.end(); }, file = path.join(root, 'feedback/votes.jsonl');
  if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return end(403);
  let body = ''; req.on('data', d => { if ((body += d).length > 500) req.destroy(); });
  req.on('end', () => { try {
    const { item, version, vote, result } = JSON.parse(body);
    if (!/^[a-z0-9-]{1,40}$/.test(item) || !/^[AB]$/.test(version) || ![1, -1].includes(vote) || !/^[a-z0-9 .]{0,20}$/.test(result)) return end(400);
    fs.mkdirSync(path.dirname(file), { recursive: true }); if (fs.existsSync(file) && fs.statSync(file).size > 5e6) return end(507);
    fs.appendFileSync(file, JSON.stringify({ day: new Date().toISOString().slice(0, 10), item, version, vote, result }) + '\n'); end(204);
  } catch (e) { end(400); } });
}
// Scoreboards, in feedback/scores.json. A submitted run is played again by tools/verify_score.js, and only what that finds counts.
const crypto = require('crypto'), { spawn } = require('child_process'), scoreFile = path.join(root, 'feedback/scores.json'), readScores = () => { try { return JSON.parse(fs.readFileSync(scoreFile, 'utf8')); } catch (e) { return { arcade: [], payday: [], errands: {}, people: {}, seen: [] }; } };
const shown = s => ({ arcade: s.arcade, payday: s.payday, errands: s.errands, earners: Object.values(s.people).sort((a, b) => b.yen - a.yen).slice(0, 20) }), plain = l => l.map(({ who, ...q }) => q);
let checking = 0;
function saveScore(req, res) {
  const end = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return end(403, { error: 'Not from here' });
  let body = ''; req.on('data', d => { if ((body += d).length > 400000) req.destroy(); });
  req.on('end', () => {
    let sent; try { sent = JSON.parse(body); } catch (e) { return end(400, { error: 'Unreadable' }); }
    const { who, name, record } = sent; if (!/^[a-z0-9]{10,30}$/.test(who) || !/^[A-Z0-9]{3}$/.test(name) || !record) return end(400, { error: 'Unreadable' }); if (checking >= 2) return end(503, { error: 'Busy, try again' });
    checking++; const p = spawn('node', [path.join(__dirname, 'verify_score.js'), game], { stdio: ['pipe', 'pipe', 'ignore'], timeout: 15000 }); let out = ''; p.stdout.on('data', d => out += d); p.stdin.on('error', () => {}); p.stdin.end(JSON.stringify(record));
    p.on('close', () => {
      checking--; let v; try { v = JSON.parse(out); } catch (e) { v = { error: 'x' }; } if (v.error || (!v.won && record.kind !== 'weekend')) return end(422, { error: 'That run does not add up' });
      const s = readScores(), id = crypto.createHash('sha256').update(JSON.stringify(record.kind === 'daily' ? [record.kind, v.day, record.parts] : [record.kind, record.parts])).digest('hex').slice(0, 24); if (s.seen.includes(id)) return end(409, { error: 'Already on the board' }); s.seen = [...s.seen, id].slice(-5000);
      const day = new Date().toISOString().slice(0, 10), put = (list, row, key, low) => { const old = list.findIndex(q => q.who === who); if (old >= 0) { if (low ? list[old][key] <= row[key] : list[old][key] >= row[key]) return old + 1; list.splice(old, 1); } list.push(row); list.sort((a, b) => low ? a[key] - b[key] : b[key] - a[key]); list.splice(20); return list.indexOf(row) + 1; };
      let place = 0; if (record.kind === 'daily') {
        if (v.day !== day) return end(422, { error: 'Daily commute ended' });
        if (s.daily?.day !== day) s.daily = { day, rows: [] };
        place = put(s.daily.rows, { who, name, time: v.time, tape: record.parts[0] }, 'time', true);
      } else if (record.kind === 'arcade') place = put(s.arcade, { who, name, day, score: v.score, corners: v.corners }, 'score'); else if (record.kind === 'weekend') place = put(s.payday, { who, name, day, yen: v.yen, fridays: v.fridays }, 'yen'); else { const k = `${record.errand}/${record.version}`; place = put(s.errands[k] ??= [], { who, name, day, time: v.time }, 'time', true); }
      s.people[who] = { name, yen: ((s.people[who] || {}).yen || 0) + v.yen }; fs.mkdirSync(path.dirname(scoreFile), { recursive: true }); fs.writeFileSync(scoreFile, JSON.stringify(s)); end(200, { place });
    });
  });
}
http.createServer((req, res) => {
  if (req.url === '/qwen') {                                 // the overnight queue, for a look from the phone. Refreshes itself
    const q = require('./qwen_status.js').status(), esc = t => String(t).replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`), row = d => `<li class="${d.result.startsWith('PASS') ? 'ok' : 'no'}">${esc(d.title)} <small>${d.result.startsWith('PASS') ? '' : d.result + ', '}${d.minutes} min</small></li>`, all = q.passed + q.failed.length + q.waiting.length + (q.now ? 1 : 0);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(`<!DOCTYPE html><html lang="en"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="60"><title>Qwen's night shift</title><style>body{background:#14173a;color:#fff;font:17px/1.5 system-ui;margin:20px;max-width:34em}h1{font-size:24px;margin:0 0 4px}progress{width:100%;height:22px;accent-color:#74d13a}ul{list-style:none;padding:0}li{padding:5px 0 5px 12px;border-left:4px solid #74d13a;margin:4px 0}li.no{border-color:#ff6a4a}small{opacity:.7}.now{background:#ffd27a;color:#2a1a10;padding:10px 12px;margin:14px 0}</style><h1>Qwen's night shift</h1><progress max="${all}" value="${q.passed + q.failed.length}"></progress><p>${q.passed} passed, ${q.failed.length} failed, ${q.waiting.length} waiting</p><div class="now">${q.now ? `Now: ${esc(q.now.title)}<br><small>try ${q.now.n}, ${q.now.minutes} min so far</small>` : q.runner ? 'Between tickets' : 'Not running'}</div><ul>${q.done.map(row).join('')}</ul></html>`);
  }
  if (req.method === 'POST' && req.url === '/score') return saveScore(req, res);
  if (req.url === '/daily') {
    const day = new Date().toISOString().slice(0, 10), daily = readScores().daily;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ day, rows: daily?.day === day ? plain(daily.rows) : [] }));
    return;
  }
  if (req.url === '/scores') { const s = shown(readScores()); s.arcade = plain(s.arcade); s.payday = plain(s.payday); s.errands = Object.fromEntries(Object.entries(s.errands).map(([k, l]) => [k, plain(l)])); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(s)); return; }
  if (req.url === '/version') { const git = (...a) => { try { return require('child_process').execFileSync('git', a, { cwd: game, encoding: 'utf8' }).trim(); } catch (e) { return ''; } }; res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(`${game === root ? 'work in progress' : 'build ' + git('rev-list', '--count', 'HEAD')} ${git('rev-parse', '--short', 'HEAD')}`); return; }
  if (req.method === 'POST' && req.url === '/feedback') return saveVote(req, res);
  if (req.method === 'POST' && req.url === '/skins/picks') return savePicks(req, res);
  if (req.url === '/skins/picks') { let all; try { all = JSON.stringify(readPicks()); } catch (e) { all = '{}'; } res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(all); return; }
  if (req.url === '/skins/candidates.json') { let all; try { all = JSON.stringify(sets()); } catch (e) { console.error(e.message); all = '[]'; } res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(all); return; }
  const f = files[req.url.split('?')[0]];
  if (!f || !fs.existsSync(path.join(game, f[0]))) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(path.join(game, f[0])).pipe(res);
}).listen(port, '0.0.0.0', () => {
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${port}`);
});
