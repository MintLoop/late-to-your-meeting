// Makes the last commit the version to play: a clean copy in .worktrees/stable.  Run: node tools/release.js
// Then serve it with: node tools/serve.js 8642 .worktrees/stable        Unfinished work: node tools/serve.js 8643
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), copy = path.join(root, '.worktrees/stable');
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim(), head = git(root, 'rev-parse', process.argv[2] || 'HEAD');
if (fs.existsSync(copy)) git(copy, 'checkout', '--quiet', '--detach', head); else git(root, 'worktree', 'add', '--detach', copy, head);
console.log(`Playing build ${git(copy, 'rev-list', '--count', 'HEAD')} (${git(copy, 'log', '-1', '--format=%h %s')})`);
