# TST-002: Tests for the Arcade rules

Write `tools/test_arcade.js` for `node --test`, using only node:test and node:assert/strict. Test the rules below against the
`Arcade` class and `blocks` function in modes.js. Fake the simulation with plain objects such as `{ events: ['corner'], metres: 40 }`.

- `track(sim)` is called once per tick and returns the points it just added. Rounding a corner pays 50, doing it at a run
  ("sweep", sent together with "corner") 25 more, a clean ice crossing 15, a save ("recover") 10. A perfect save sends both "recover"
  and "perfect" and pays 50, not 60.
- Points are multiplied. The multiplier starts at 1, grows by 0.25 after every corner, stops at 3, and a fall puts it back to 1.
- `score` is the points plus the whole metres run. `corners` counts corners. After `finish()` the run is over and nothing more counts.
- The same seed always gives the same streets, and different seeds give different ones.
- Streets never turn the same way three times in a row, for any seed. Try at least 30 seeds.
- Later streets are harder: over 30 seeds, streets 30 to 60 have clearly more ice than streets 0 to 5.

The checker also runs your tests on 12 broken copies of the rules, and they must notice every one.
Take the numbers from this ticket, not from the code. If the code disagrees with this ticket, say so in your note.

```json
{"output": "tools/test_arcade.js", "check": "node tools/check_arcade_tests.js", "type": "RELIABILITY", "capability": "assure.code"}
```
