# Levels

`candidates/` holds levels submitted by the level designer (Qwen 4, through Hermes). They are **not in the game**.
Play them at `/?test` on the test server. Approved ones move into the week by hand.

```json
{ "name": "Short title", "idea": "One sentence on what it asks of the player.",
  "clock": 11.0, "door": 28, "side": -1, "ice": [[9, 11, "right"], [20, 22, "left"]] }
```

- Distances are metres from the start. `door` is the middle of a 2 m wide doorway. `clock` is seconds.
- `side` is always -1 (door on the left) until the renderer can build a right-hand office.
- `ice` is `[start, end, slush side]`. The slush strip is a slow but safe way around. Ice in the doorway always covers
  the door side, whatever the third value says.

Send a ticket: `node tools/hermes_run.js LVL-001`. Check a level: `node tools/check_level.js levels/candidates/LVL-001.json`.
