// Detect drift from the reviewed runtime dependencies. This cannot evaluate artwork or ownership.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('Commercial release includes the reviewed Three.js, race recordings and notices', () => {
  for (const [file, digest] of Object.entries({
    'lib/three.min.js': '9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2',
    'fly.js': 'fee08f657d0f0f343a839498b15e1819336d654c963511132ed3011fc0279f5e',
    'NOTICES.txt': '8edcf4b2b1122ee3d0d97fa63c80242b105b2d988bc973358878d84ad1cbd48c',
  })) {
    assert.equal(crypto.createHash('sha256').update(read(file)).digest('hex'), digest, 'Review changes to ' + file);
  }
  const html = read('index.html');
  assert.match(html, /href="NOTICES.txt"/);
  assert.match(read('tools/serve.js'), /'\/NOTICES.txt': \['NOTICES.txt', 'text\/plain'\]/);
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const runtime = [html, ...files.map(read)].join('\n');
  assert.doesNotMatch(runtime, /flywire|by[- ]nc|\.fly\//i);
  assert.deepEqual([...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]),
    ['https://fonts.googleapis.com/css2?family=Press+Start+2P&family=DotGothic16&display=swap']);
});
