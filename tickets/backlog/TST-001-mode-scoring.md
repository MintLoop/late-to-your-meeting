# TST-001: Independent tests for the three modes

Write tests for `modes.js`. You did not write that file, which is the point: test what the rules say, not what the code does.

The rules are in docs/V2_DECISIONS.md, in the section "Addendum: three game modes". Read modes.js for names and shapes only.
A finished commute can be faked: `{ state: 'WIN', carry: { hp: 80, sp: 50, spare: 30 } }`. States: WIN, LATE, REMOTE.

Write `tools/test_modes.js` with node:test and node:assert/strict, no other packages. Cover at least:
1. A first week pays 100 per meeting, and a failed first week keeps the meetings already made.
2. Double Overtime from 500: 1500 when cleared, 0 when failed on any day.
3. Weekend Warrior from 500 with the restaurant: 1100 when cleared, 500 when the workweek fails.
4. A failed bonus route pays no bonus and still starts Monday.
5. After a second cleared Friday all three choices are offered again, and they stake the new total.
6. A Friday cannot pay twice: extra finish() and choose() calls change nothing.
7. A posted best never goes down, and a lost wager cannot erase it.
8. Classic counts one per meeting, ends on LATE and on REMOTE, and keeps the streak as its score.
9. Sleep Deprivation: a fall resets the combo, the score is the highest combo, and the same seed gives the same street.
10. Sleep Deprivation unlocks after one Friday and three perfect recoveries, and Save survives broken storage.

If a rule and the code disagree, keep the failing test and say so in your reply. Do not change modes.js.
The check runs your tests against modes.js, then against deliberately broken copies. Your tests must catch the broken ones.

```json
{"output": "tools/test_modes.js", "check": "node tools/check_mode_tests.js", "type": "RELIABILITY", "capability": "assure.code"}
```
