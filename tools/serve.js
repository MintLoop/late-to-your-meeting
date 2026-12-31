// Serves the game (and only the game) on the local network so a phone can open it.  Run: node tools/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), port = +process.argv[2] || 8642;
const files = { '/': ['index.html', 'text/html'] };
for (const f of ['index.html', 'sim.js', 'modes.js', 'routes.js', 'themes.js', 'lines.js', 'world.js', 'skins.js', 'gallery.js', 'lib/three.min.js', 'levels/playtest.js']) files['/' + f] = [f, f.endsWith('html') ? 'text/html' : 'text/javascript'];
// The skin gallery: every submitted set in one answer, and a place to leave the picks.
const dir = path.join(root, 'skins/candidates'), sets = () => fs.readdirSync(dir).filter(f => /^SKN-\d{3}\.json$/.test(f)).sort().map(f => ({ id: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
function savePicks(req, res) {
  const end = code => { res.writeHead(code); res.end(); };
  // Only the gallery page itself may write, and only known skins with one of two answers.
  if (req.headers.origin !== 'http://' + req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return end(403);
  let body = ''; req.on('data', d => { if ((body += d).length > 20000) req.destroy(); });
  req.on('end', () => { try {
    const known = new Set(sets().flatMap(s => s.skins.map(k => s.id + '/' + k.name))), sent = JSON.parse(body), picks = {};
    for (const id of known) if (sent[id] === 'keep' || sent[id] === 'toss') picks[id] = sent[id];
    fs.writeFileSync(path.join(root, 'skins/picks.json'), JSON.stringify(picks, null, 1) + '\n'); end(204);
  } catch (e) { end(400); } });
}
http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/skins/picks') return savePicks(req, res);
  if (req.url === '/skins/candidates.json') { let list; try { list = JSON.stringify(sets()); } catch (e) { list = '[]'; } res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(list); return; }
  const f = files[req.url.split('?')[0]];
  if (!f || !fs.existsSync(path.join(root, f[0]))) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(path.join(root, f[0])).pipe(res);
}).listen(port, '0.0.0.0', () => {
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${port}`);
});
