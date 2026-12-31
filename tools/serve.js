// Serves the game (and only the game) on the local network so a phone can open it.  Run: node tools/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), port = +process.argv[2] || 8642;
const files = { '/': ['index.html', 'text/html'] };
for (const f of ['index.html', 'sim.js', 'modes.js', 'routes.js', 'themes.js', 'lines.js', 'world.js', 'lib/three.min.js', 'levels/playtest.js']) files['/' + f] = [f, f.endsWith('html') ? 'text/html' : 'text/javascript'];
http.createServer((req, res) => {
  const f = files[req.url.split('?')[0]];
  if (!f || !fs.existsSync(path.join(root, f[0]))) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': f[1] + '; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(path.join(root, f[0])).pipe(res);
}).listen(port, '0.0.0.0', () => {
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${port}`);
});
