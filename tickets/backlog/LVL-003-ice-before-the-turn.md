# LVL-003: Ice before the turn

- Role: level designer (Qwen 4 through Hermes)
- Type: PRODUCT
- Output: exactly one file, `levels/candidates/LVL-003.json`
- Verified by: `node tools/check_level.js levels/candidates/LVL-003.json`
- Approved by: Ben, after playing it. Nothing here enters the game before that.

## Brief

The second patch sits a few metres before the door, so the player has to slow down early and still make the turn.

```json
{"tier": "medium", "requires": {"patches": [2, 2], "last_ice_to_door": [2, 5]}}
```

## Done when

- The checker prints `RESULT: PASS`.
- No other file is changed. Movement rules, bots, checker and tickets are off limits.
- The name is short and dry, like an office worker's inner voice. No real brand names.
