// Serves the game (and only the game) on the local network so a phone can open it.  Run: node tools/serve.js [port] [folder]
// Without a folder it serves the files being worked on. node tools/release.js keeps a finished copy to serve instead.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), game = path.resolve(process.argv[3] || root), port = +process.argv[2] || 8642;
const files = { '/': ['index.html', 'text/html'] };
for (const f of ['index.html', 'sim.js', 'pieces.js', 'kept.js', 'obstacles.js', 'errands.js', 'modes.js', 'routes.js', 'themes.js', 'scenery.js', 'lines.js', 'world.js', 'skins.js', 'wardrobe.js', 'gallery.js', 'lib/three.min.js', 'levels/playtest.js']) files['/' + f] = [f, f.endsWith('html') ? 'text/html' : 'text/javascript'];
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
http.createServer((req, res) => {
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
