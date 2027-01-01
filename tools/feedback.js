// What people voted, best liked first, with A and B next to each other.  Run: node tools/feedback.js
const fs = require('fs'), path = require('path'), file = path.join(__dirname, '../feedback/votes.jsonl'), sum = {};
if (!fs.existsSync(file)) { console.log('No votes yet.'); process.exit(0); }
for (const line of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) { const { item, version, vote } = JSON.parse(line), q = (sum[item] ??= {})[version] ??= { up: 0, down: 0 }; q[vote > 0 ? 'up' : 'down']++; }
const share = q => q ? `${Math.round(100 * q.up / (q.up + q.down))}% of ${q.up + q.down}` : '-', total = v => Object.values(v).reduce((n, q) => n + q.up, 0) / Object.values(v).reduce((n, q) => n + q.up + q.down, 0);
console.log(`${'liked by'.padEnd(22)}${'A'.padEnd(14)}B`);
for (const [item, v] of Object.entries(sum).sort((a, b) => total(b[1]) - total(a[1]))) {
  const few = v.A && v.B && Math.min(v.A.up + v.A.down, v.B.up + v.B.down) < 20 ? '   (too few votes to choose)' : ''; console.log(item.padEnd(22) + share(v.A).padEnd(14) + share(v.B) + few);
}
