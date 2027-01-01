# ERR-001: Twelve more errands

Errands are short trips against the clock with a medal at the end. Write twelve. Read `errands.js` first: it explains every field and
holds ten examples. Do not reuse their names, lines or layouts.

Write one JSON file: `{ "name": "Set title", "errands": [ ... ] }`. Each errand has `id` (small letters and dashes), `name` (up to 20
characters), `from` (up to 14), `to` (bus, tour, station, office, mart, cafe, home, restaurant or karaoke), `look` (0 to 7), `line`
(shown when you arrive: one dry sentence, up to 58 characters, no exclamation marks) and `routes`. Leave `medals` out: they are measured.

- `routes` has a version `A`, and for at least 5 of the 12 also a `B`. A and B are the same trip done two ways: one a straight `dash`
  (one leg, 30 to 50 m, with obstacles to dodge), the other `winding` (2 to 4 legs of 16 to 36 m, joined by corners). Players vote on
  which one is more fun, so make both good.
- `side` is the way each leg turns, -1 left or 1 right. Never three the same way in a row. The last leg ends at a door on that side.
- Ice starts at 7 m or later, patches are 1 to 3 m long and 4 m apart. It stays 5 m away from a corner, but may lie in front of the last
  door. The first patch of a leg needs room to see it coming.
- Obstacles are `[kind, metres, lane]`, kinds still, crossing, sliding, stopping and works, from 8 m on, 7 m apart, 6 m before a corner or
  door (stopping 13 m), and never closer than 2 m before or 3.5 m after ice. A `vending` machine needs 2.5 m clear of both.
- Order them from easy to hard. Think of real trips somebody is late for, in Japan or the United States, and vary the length.

```json
{"output": "errands/candidates/ERR-001.json", "check": "node tools/check_errands.js errands/candidates/ERR-001.json", "type": "PRODUCT", "capability": "level designer"}
```
